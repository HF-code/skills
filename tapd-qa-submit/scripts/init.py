#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""提测技能初始化 / 自检：检查 Python、邮箱凭据、TAPD MCP 配置，缺邮箱凭据时生成 mail.json 模板。

用法:
    python init.py          # 检查并打印中文引导（只读；模板不存在时才创建，不覆盖已有 mail.json）
    python init.py --json   # 输出机器可读 JSON（不含任何凭据值）

安全约定：只读检查，不发送任何邮件，不覆盖已有 mail.json，绝不回显 password / token。
"""

import argparse
import json
import os
import platform
import shutil
import sys

SKILL_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEMPLATE = os.path.join(SKILL_DIR, "templates", "mail.json.example")
CONFIG_DIR = os.path.join(os.path.expanduser("~"), ".tapd-qa-submit")
CONFIG_PATH = os.path.join(CONFIG_DIR, "mail.json")
MCP_CANDIDATES = [
    os.path.join(os.path.expanduser("~"), ".codebuddy", "mcp.json"),
    os.path.join(os.path.expanduser("~"), ".claude.json"),
    os.path.join(os.path.expanduser("~"), ".cursor", "mcp.json"),
    os.path.join(os.path.expanduser("~"), ".workbuddy", "mcp.json"),
]
# 模板里的占位值，出现即为未填写
PLACEHOLDER_MARKERS = ("yourdomain.com", "<", "your-", "xxx")


def _is_placeholder(value):
    """判断字段是否为空或仍是模板占位值"""
    text = str(value or "").strip()
    return (not text) or any(marker in text for marker in PLACEHOLDER_MARKERS)


def email_status():
    """检查邮箱凭据状态；缺失时仅创建模板，返回不含敏感值的摘要"""
    result = {
        "path": CONFIG_PATH,
        "exists": os.path.exists(CONFIG_PATH),
        "created": False,
        "source": "file",
        "missing_fields": [],
        "errors": [],
        "configured": False,
    }

    # 环境变量方式（ALIYUN_MAIL_USER / ALIYUN_MAIL_PASS）也算已配置，无需文件
    if os.environ.get("ALIYUN_MAIL_USER", "").strip() and os.environ.get("ALIYUN_MAIL_PASS", "").strip():
        result["source"] = "env"
        result["configured"] = True
        return result

    if not result["exists"]:
        try:
            os.makedirs(CONFIG_DIR, exist_ok=True)
            shutil.copyfile(TEMPLATE, CONFIG_PATH)
            result["exists"] = True
            result["created"] = True
        except OSError as exc:
            result["errors"].append("创建模板失败：%s" % exc)
            return result

    try:
        with open(CONFIG_PATH, "r", encoding="utf-8-sig") as fh:
            data = json.load(fh)
    except Exception as exc:  # noqa: BLE001 - 任何解析错误都要转成可读提示
        result["errors"].append("mail.json 不是合法 JSON：%s" % exc)
        return result

    if not isinstance(data, dict):
        result["errors"].append("mail.json 顶层必须是 JSON 对象")
        return result

    for key in ("user", "password"):
        if _is_placeholder(data.get(key)):
            result["missing_fields"].append(key)
    result["configured"] = not result["missing_fields"]
    return result


def mcp_status():
    """在常见 MCP 配置文件中查找 TAPD 条目（只报告位置与条目名，不输出内容）"""
    found = []
    for path in MCP_CANDIDATES:
        if not os.path.exists(path):
            continue
        try:
            with open(path, "r", encoding="utf-8-sig") as fh:
                raw = fh.read()
        except OSError:
            continue
        if "tapd" not in raw.lower():
            continue
        entry = {"path": path, "servers": []}
        try:
            data = json.loads(raw)
            servers = data.get("mcpServers") if isinstance(data, dict) else None
            if isinstance(servers, dict):
                for name, cfg in servers.items():
                    blob = (str(name) + json.dumps(cfg, ensure_ascii=False)).lower()
                    if "tapd" in blob:
                        entry["servers"].append(name)
        except Exception:  # noqa: BLE001 - JSON 可能含注释，按纯文本命中处理
            pass
        found.append(entry)
    return {"found": found}


def render(result):
    """把检查结果渲染成中文引导文本（不含任何凭据）"""
    lines = []
    lines.append("提测技能配置自检（init）")
    lines.append("=" * 32)

    py = result["python"]
    lines.append("[%s] Python：%s（需 3.9+；仅写草稿/发信用，不影响出 Markdown 表格）" % (py["ok"] and "OK" or "WARN", py["version"]))

    email = result["email"]
    if email["configured"] and email["source"] == "env":
        lines.append("[OK] 邮箱凭据：已通过环境变量 ALIYUN_MAIL_USER / ALIYUN_MAIL_PASS 配置")
    elif email["configured"]:
        lines.append("[OK] 邮箱凭据：已填写（%s）" % email["path"])
    elif email["errors"]:
        for err in email["errors"]:
            lines.append("[WARN] 邮箱凭据：%s" % err)
        lines.append("       修复后重新运行 init；文件：%s" % email["path"])
    else:
        if email["created"]:
            lines.append("[WARN] 邮箱凭据：未配置，已生成模板 → %s" % email["path"])
        else:
            lines.append("[WARN] 邮箱凭据：模板已存在但未填完 → %s" % email["path"])
        lines.append("       还差字段：%s" % ("、".join(email["missing_fields"]) or "无"))
        lines.append("       需要你做的：用记事本/编辑器打开上面的 mail.json，只填：")
        lines.append("       - user：你的完整邮箱地址（如 name@vzan.com）")
        lines.append("       - password：阿里邮箱「客户端安全密码/授权码」（网页版 设置 → 安全设置，不是登录密码）")
        lines.append("       - to / cc：收件人/抄送（模板已按默认部门填好，可改）")
        lines.append("       不想用文件也可以设环境变量 ALIYUN_MAIL_USER / ALIYUN_MAIL_PASS")

    mcp = result["mcp"]
    if mcp["found"]:
        for entry in mcp["found"]:
            names = "、".join(entry["servers"]) or "（文本含 tapd，条目名未解析）"
            lines.append("[OK] TAPD MCP：在 %s 发现条目：%s" % (entry["path"], names))
        lines.append("       仍以当前会话实际调用 TAPD 工具为准；失败就检查该条目的 TAPD_ACCESS_TOKEN")
    else:
        lines.append("[WARN] TAPD MCP：未在常见配置文件中发现 TAPD 条目")
        lines.append("       配置位置：%USERPROFILE%\\.codebuddy\\mcp.json（或当前 IDE 的 MCP 设置），mcpServers 里加：")
        lines.append('       "TAPD MCP Server": {')
        lines.append('         "type": "stdio", "command": "uvx", "args": ["mcp-server-tapd"],')
        lines.append('         "env": { "TAPD_ACCESS_TOKEN": "<自己的 TAPD 个人访问令牌>",')
        lines.append('                  "TAPD_API_BASE_URL": "https://api.tapd.cn",')
        lines.append('                  "TAPD_BASE_URL": "https://www.tapd.cn" } }')
        lines.append("       个人访问令牌：TAPD → 我的设置 → 个人访问令牌 → 创建（先装 uv 才能用 uvx）")

    lines.append("")
    lines.append("下一步：")
    if not email["configured"]:
        lines.append("- 按上面说明填完 mail.json（不配也能用，只是不写草稿/不发信）")
    lines.append("- 填好后重启 IDE 或重开会话，直接说「提测 <需求链接>」→ 出稿+写草稿箱；")
    lines.append("  想直接发就说「发送提测邮件 <需求链接>」（字段有不确定会先停下来问你）")
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description="提测技能初始化/自检（不发送邮件、不回显凭据）")
    parser.add_argument("--json", action="store_true", help="输出 JSON")
    args = parser.parse_args()

    result = {
        "python": {
            "ok": sys.version_info >= (3, 9),
            "version": "%s.%s.%s" % sys.version_info[:3],
            "platform": platform.system(),
        },
        "email": email_status(),
        "mcp": mcp_status(),
    }

    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        print(render(result))
    return 0


if __name__ == "__main__":
    sys.exit(main())
