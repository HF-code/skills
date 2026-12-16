// Register ONE record (with one or more project/branch rows) in the internal 工作记录 app via ego-browser.
// ego-browser nodejs strips env vars, so inject config as a global before this script:
//   ego-browser nodejs -e "globalThis.__WORK_RECORD_CONFIG = $(cat config.json); $(cat scripts/register.js)"
// Config fields: name, tapdUrl, releaseDate (YYYY-MM-DD), version ("独立"|"大版"),
//                projects: [{ projectKeyword, projectTitle, branch }, ...],
//                optional remark, dryRun, allowDuplicate.
// Legacy single-row fields projectKeyword/projectTitle/branch are accepted as fallback.
const cfg = globalThis.__WORK_RECORD_CONFIG
if (!cfg) throw new Error('globalThis.__WORK_RECORD_CONFIG is required')
for (const k of ['name', 'tapdUrl', 'releaseDate', 'version']) {
  if (!cfg[k]) throw new Error('missing config field: ' + k)
}
const rawProjects =
  Array.isArray(cfg.projects) && cfg.projects.length
    ? cfg.projects
    : cfg.projectKeyword || cfg.projectTitle || cfg.branch
      ? [{ projectKeyword: cfg.projectKeyword, projectTitle: cfg.projectTitle, branch: cfg.branch }]
      : []
if (!rawProjects.length) throw new Error('projects[] is required')
const seenPairs = new Set()
const projects = []
for (const [i, p] of rawProjects.entries()) {
  for (const k of ['projectKeyword', 'projectTitle', 'branch']) {
    if (!p || !p[k]) throw new Error(`missing projects[${i}].${k}`)
  }
  const key = p.projectTitle + '\u0000' + p.branch
  if (seenPairs.has(key)) continue
  seenPairs.add(key)
  projects.push(p)
}
const WORK_URL = 'http://192.168.80.62:8080/#/'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const norm = s => String(s || '').replace(/\s+/g, ' ').trim()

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
    // Always start from a fresh modal so row count is predictable (fresh modal has 1 project row).
    const modalOpen = await page.evaluate(() => !!document.querySelector('.ant-modal #name'))
    if (modalOpen) {
      await page.click('.ant-modal-close').catch(() => {})
      await sleep(300)
    }
    await page.click('button:has-text("登记需求")')
    await page.waitForSelector('#name', { state: 'visible', timeout: 5000 })
    await sleep(300)

    await page.fill('#name', cfg.name)
    await page.fill('#tapdUrl', cfg.tapdUrl)
    await page.fill('#releaseDate', cfg.releaseDate)
    await page.keyboard.press('Enter')
    await sleep(200)
    if (cfg.remark) await page.fill('#remark', cfg.remark)

    const clickSelectCenter = async (locatorFn, arg) => {
      const rect = arg === undefined ? await page.evaluate(locatorFn) : await page.evaluate(locatorFn, arg)
      if (!rect) throw new Error('select rect not found')
      await page.mouse.click(rect.x + rect.width / 2, rect.y + rect.height / 2, { label: '选择下拉项' })
      await sleep(350)
    }

    // Version select (readonly #version inside .ant-select; modal select index 0)
    await clickSelectCenter(() => {
      const el = document.querySelector('#version')
      return el ? el.closest('.ant-select').getBoundingClientRect().toJSON() : null
    })
    const verSel = `.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option[title="${cfg.version}"]`
    await page.waitForSelector(verSel, { state: 'visible', timeout: 3000 })
    await page.click(verSel)
    await sleep(250)

    // Add the remaining project rows (one requirement = one modal with N project rows)
    for (let i = 1; i < projects.length; i++) {
      await page.click('button:has-text("添加项目分支")')
      await sleep(300)
    }
    const rowCount = await page.evaluate(
      () => document.querySelectorAll('.ant-modal input[placeholder^="开发分支"]').length
    )
    if (rowCount !== projects.length) {
      throw new Error(`expected ${projects.length} project rows, got ${rowCount}`)
    }

    // Fill every project select (index 0 is version; project rows start at index 1) + its branch
    for (let i = 0; i < projects.length; i++) {
      const p = projects[i]
      await clickSelectCenter((rowIdx) => {
        const selects = [...document.querySelectorAll('.ant-modal .ant-select')]
        const el = selects[rowIdx + 1]
        return el ? el.getBoundingClientRect().toJSON() : null
      }, i)
      await page.keyboard.type(p.projectKeyword)
      await sleep(450)
      const options = await page.evaluate(() =>
        [...document.querySelectorAll('.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option')].map(
          el => el.getAttribute('title') || (el.innerText || '').trim()
        )
      )
      const chosen =
        options.find(t => t === p.projectTitle) ||
        options.find(t => t.includes(p.projectTitle)) ||
        options.find(t => t.includes(p.projectKeyword))
      if (!chosen) {
        throw new Error(`project option not found for row ${i}: keyword=${p.projectKeyword} options=${JSON.stringify(options)}`)
      }
      await page.click(
        `.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option[title="${chosen.replace(/"/g, '\\"')}"]`
      )
      await sleep(250)
      await page.fill(`.ant-modal input[placeholder^="开发分支"] >> nth=${i}`, p.branch)
      await sleep(150)
    }

    const filled = await page.evaluate(() => {
      const modal = document.querySelector('.ant-modal')
      const selects = [...modal.querySelectorAll('.ant-select')]
      const branchInputs = [...modal.querySelectorAll('input[placeholder^="开发分支"]')]
      return {
        name: modal.querySelector('#name').value,
        tapdUrl: modal.querySelector('#tapdUrl').value,
        releaseDate: modal.querySelector('#releaseDate').value,
        remark: modal.querySelector('#remark') ? modal.querySelector('#remark').value : '',
        version: selects[0] ? (selects[0].innerText || '').trim() : '',
        projects: selects.slice(1).map((el, idx) => ({
          project: (el.innerText || '').trim(),
          branch: branchInputs[idx] ? branchInputs[idx].value : ''
        }))
      }
    })
    const versionOk = norm(filled.version).includes(cfg.version)
    const projectsOk =
      filled.projects.length === projects.length &&
      filled.projects.every((row, i) => norm(row.project).includes(projects[i].projectTitle) && row.branch === projects[i].branch)
    if (
      filled.name !== cfg.name ||
      filled.tapdUrl !== cfg.tapdUrl ||
      filled.releaseDate !== cfg.releaseDate ||
      !versionOk ||
      !projectsOk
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
          recordCount: [...document.querySelectorAll('a')].filter(a => (a.getAttribute('href') || '').includes(tapd)).length
        }),
        cfg.tapdUrl
      )
      if (result.modalVisible || result.recordCount < 1) {
        throw new Error('save verification failed: ' + JSON.stringify(result))
      }
      if (result.recordCount > 1 && !cfg.allowDuplicate) {
        throw new Error('multiple records found for the same TAPD story: ' + JSON.stringify(result))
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
