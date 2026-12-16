// Register one record in the internal 工作记录 app via ego-browser.
// ego-browser nodejs strips env vars, so inject config as a global before this script:
//   ego-browser nodejs -e "globalThis.__WORK_RECORD_CONFIG = $(cat config.json); $(cat scripts/register.js)"
// Config fields: name, tapdUrl, releaseDate (YYYY-MM-DD), version ("独立"|"大版"),
//                projectKeyword, projectTitle, branch, optional remark, dryRun, allowDuplicate.
const cfg = globalThis.__WORK_RECORD_CONFIG
if (!cfg) throw new Error('globalThis.__WORK_RECORD_CONFIG is required')
for (const k of ['name', 'tapdUrl', 'releaseDate', 'version', 'projectKeyword', 'projectTitle', 'branch']) {
  if (!cfg[k]) throw new Error('missing config field: ' + k)
}
const WORK_URL = 'http://192.168.80.62:8080/#/'
const sleep = ms => new Promise(r => setTimeout(r, ms))

let task = null
try {
  const spaces = await listTaskSpaces()
  const workSpace = spaces.find(
    s => s.ownership === 'user' && Array.isArray(s.recentTabTitles) && s.recentTabTitles.includes('工作记录')
  )
  let page
  if (workSpace) {
    task = await claimTaskSpace(workSpace.id)
    const tabs = await task.tabs()
    const tab =
      tabs.find(t => (t.url || '').includes('192.168.80.62:8080')) ||
      tabs.find(t => t.title === '工作记录') ||
      tabs.find(t => t.active)
    if (!tab) throw new Error('no tab found in work-record space')
    page = tab.label ? task.page(tab.label) : await task.adopt(tab.page)
  } else {
    task = await taskSpace('work-record-register')
    page = task.page('p1')
    await page.goto(WORK_URL)
  }
  await sleep(400)
  if (!(await page.url()).includes('192.168.80.62:8080')) {
    await page.goto(WORK_URL)
    await sleep(800)
  }

  const ready = await page.evaluate(() => /登记需求/.test(document.body.innerText || ''))
  if (!ready) throw new Error('工作记录页面未就绪或未登录: ' + (await page.url()))

  const already = await page.evaluate(
    (tapd) => [...document.querySelectorAll('a')].some(a => (a.getAttribute('href') || '').includes(tapd)),
    cfg.tapdUrl
  )
  if (already && !cfg.allowDuplicate) {
    const receipt = await task.finish({ keep: [] }).catch(() => null)
    task = null
    console.log(JSON.stringify({ ok: false, reason: 'already-registered', tapdUrl: cfg.tapdUrl, receipt }, null, 2))
  } else {
    const modalOpen = await page.evaluate(() => !!document.querySelector('.ant-modal #name'))
    if (!modalOpen) {
      await page.click('button:has-text("登记需求")')
      await page.waitForSelector('#name', { state: 'visible', timeout: 5000 })
    }
    await sleep(300)

    await page.fill('#name', cfg.name)
    await page.fill('#tapdUrl', cfg.tapdUrl)
    await page.fill('#releaseDate', cfg.releaseDate)
    await page.keyboard.press('Enter')
    await sleep(200)
    if (cfg.remark) await page.fill('#remark', cfg.remark)

    const clickSelectCenter = async locatorFn => {
      const rect = await page.evaluate(locatorFn)
      if (!rect) throw new Error('select rect not found')
      await page.mouse.click(rect.x + rect.width / 2, rect.y + rect.height / 2, { label: '选择下拉项' })
      await sleep(350)
    }

    // Version select (readonly #version inside .ant-select)
    await clickSelectCenter(() => {
      const el = document.querySelector('#version')
      return el ? el.closest('.ant-select').getBoundingClientRect().toJSON() : null
    })
    const verSel = `.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option[title="${cfg.version}"]`
    await page.waitForSelector(verSel, { state: 'visible', timeout: 3000 })
    await page.click(verSel)
    await sleep(250)

    // Project select
    await clickSelectCenter(() => {
      const el = [...document.querySelectorAll('.ant-modal .ant-select')].find(e => {
        const t = (e.innerText || '').trim()
        return t.includes('选择项目') || /（/.test(t) || /\(/.test(t)
      })
      return el ? el.getBoundingClientRect().toJSON() : null
    })
    await page.keyboard.type(cfg.projectKeyword)
    await sleep(450)
    const options = await page.evaluate(() =>
      [...document.querySelectorAll('.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option')].map(
        el => el.getAttribute('title') || (el.innerText || '').trim()
      )
    )
    const chosen =
      options.find(t => t === cfg.projectTitle) ||
      options.find(t => t.includes(cfg.projectTitle)) ||
      options.find(t => t.includes(cfg.projectKeyword))
    if (!chosen) throw new Error('project option not found: keyword=' + cfg.projectKeyword + ' options=' + JSON.stringify(options))
    await page.click(
      `.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option[title="${chosen.replace(/"/g, '\\"')}"]`
    )
    await sleep(250)

    await page.fill('.ant-modal input[placeholder^="开发分支"]', cfg.branch)
    await sleep(200)

    const filled = await page.evaluate(() => {
      const modal = document.querySelector('.ant-modal')
      return {
        name: modal.querySelector('#name').value,
        tapdUrl: modal.querySelector('#tapdUrl').value,
        releaseDate: modal.querySelector('#releaseDate').value,
        remark: modal.querySelector('#remark') ? modal.querySelector('#remark').value : '',
        branch: modal.querySelector('input[placeholder^="开发分支"]')?.value || '',
        selects: [...modal.querySelectorAll('.ant-select')].map(e => (e.innerText || '').trim())
      }
    })
    if (
      filled.name !== cfg.name ||
      filled.tapdUrl !== cfg.tapdUrl ||
      filled.releaseDate !== cfg.releaseDate ||
      filled.branch !== cfg.branch
    ) {
      throw new Error('filled form mismatch: ' + JSON.stringify(filled))
    }

    if (cfg.dryRun) {
      await page.click('.ant-modal-close')
      await sleep(300)
      const receipt = await task.finish({ keep: [] }).catch(() => null)
      task = null
      console.log(JSON.stringify({ ok: true, dryRun: true, filled, receipt }, null, 2))
    } else {
      await page.click('.ant-modal .ant-btn-primary')
      await sleep(1200)
      const result = await page.evaluate(
        (tapd) => ({
          modalVisible: !!document.querySelector('.ant-modal'),
          toast: [...document.querySelectorAll('.ant-message-notice-content')].map(e => (e.innerText || '').trim()),
          recordExists: [...document.querySelectorAll('a')].some(a => (a.getAttribute('href') || '').includes(tapd))
        }),
        cfg.tapdUrl
      )
      if (result.modalVisible || !result.recordExists) {
        throw new Error('save verification failed: ' + JSON.stringify(result))
      }
      await page.evaluate((tapd) => {
        const a = [...document.querySelectorAll('a')].find(x => (x.getAttribute('href') || '').includes(tapd))
        if (a) a.scrollIntoView({ block: 'center' })
      }, cfg.tapdUrl)
      const receipt = await task.finish({ keep: [] }).catch(() => null)
      task = null
      console.log(JSON.stringify({ ok: true, saved: result, filled, receipt }, null, 2))
    }
  }
} catch (err) {
  if (task) await task.finish({ keep: [] }).catch(() => null)
  throw err
}
