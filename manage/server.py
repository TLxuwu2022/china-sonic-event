#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
中国索尼克线下活动情报 · 本地管理后台

只监听 127.0.0.1，仅本机可访问。
  /            → 前台首页
  /menu.html  → 管理后台（需要登录）
  /api/*       → 登录、读写活动数据

数据写入：data/events.json（真源）与 data/events.js（前台读取）。
"""

import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import shutil
import subprocess
import sys
import time
import urllib.request
from http.server import SimpleHTTPRequestHandler, HTTPServer
from socketserver import ThreadingMixIn
from urllib.parse import urlparse


class ThreadingHTTPServer(ThreadingMixIn, HTTPServer):
    """兼容 Python 3.6（3.7 才内置 ThreadingHTTPServer）"""
    daemon_threads = True
    allow_reuse_address = True

MANAGE_DIR = os.path.dirname(os.path.abspath(__file__))
SITE_ROOT = os.path.dirname(MANAGE_DIR)
ROOT = SITE_ROOT
DATA_JS = os.path.join(SITE_ROOT, "data", "events.js")
DATA_JSON = os.path.join(SITE_ROOT, "data", "events.json")
CONFIG_PATH = os.path.join(MANAGE_DIR, "admin-config.json")

HOST = os.environ.get("SONIC_ADMIN_HOST", "127.0.0.1")
PORT = int(os.environ.get("SONIC_ADMIN_PORT", "8765"))
DEFAULT_USER = "admin"
DEFAULT_PASSWORD = "sonic2026"

# 不允许通过静态服务下载的文件
BLOCKED_NAMES = {"admin-config.json", "server.py", "启动后台.bat"}
BLOCKED_PREFIXES = ("data/events.json", "tools/", "__pycache__/")

LOGIN_MAX_FAILS = 5
LOGIN_LOCK_SECONDS = 60
_fails = {}  # ip -> [count, until]

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass


# ---------------------------------------------------------------- 配置

def hash_password(password, salt_hex):
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), bytes.fromhex(salt_hex), 200_000)
    return base64.b64encode(dk).decode()


def new_config():
    salt = secrets.token_hex(16)
    cfg = {
        "username": DEFAULT_USER,
        "salt": salt,
        "password_hash": hash_password(DEFAULT_PASSWORD, salt),
        "secret": secrets.token_hex(32),
        "session_ttl": 3600,
        "must_change_password": True,
        "created": time.time(),
    }
    save_config(cfg)
    return cfg


def load_config():
    if os.path.exists(CONFIG_PATH):
        try:
            with open(CONFIG_PATH, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception as exc:
            print(f"[warn] 配置文件读取失败，将重新生成：{exc}")
            return new_config()
    return new_config()


def save_config(cfg):
    tmp = CONFIG_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)
    os.replace(tmp, CONFIG_PATH)


CONFIG = load_config()


# ---------------------------------------------------------------- 用户

USERS_JSON = os.path.join(MANAGE_DIR, "users.json")


def save_users(users):
    tmp = USERS_JSON + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(users, f, ensure_ascii=False, indent=2)
    os.replace(tmp, USERS_JSON)


def load_users():
    """多用户表；首次运行从旧配置迁移出管理员账号。"""
    users = None

    if os.path.exists(USERS_JSON):
        try:
            with open(USERS_JSON, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, list) and data:
                users = data
        except Exception as exc:
            print(f"[warn] 用户表读取失败：{exc}")

    if users is None:
        users = [{
            "username": CONFIG.get("username") or DEFAULT_USER,
            "salt": CONFIG.get("salt"),
            "password_hash": CONFIG.get("password_hash"),
            "created": CONFIG.get("created") or time.time(),
        }]
        print(f"[users] 初始化账号：{users[0]['username']}")

    # 补齐字段：老账号默认已通过，第一个账号视为管理员
    changed = False
    for index, user in enumerate(users):
        if "approved" not in user:
            user["approved"] = True
            changed = True
        if "role" not in user:
            user["role"] = "superadmin" if index == 0 else "editor"
            changed = True
        # 迁移：最早的管理员升级为超级管理员
        if index == 0 and user.get("role") == "admin":
            user["role"] = "superadmin"
            changed = True
        user["approved"] = bool(user.get("approved"))
    if changed:
        save_users(users)

    return users


USERS = load_users()


def find_user(username):
    name = str(username or "").strip().lower()
    for user in USERS:
        if str(user.get("username", "")).lower() == name:
            return user
    return None


def check_password(user, password):
    if not user or not user.get("salt"):
        return False
    return hmac.compare_digest(hash_password(password, user["salt"]), user["password_hash"])


# ---------------------------------------------------------------- 会话

def make_token(cfg, username):
    exp = int(time.time()) + int(cfg.get("session_ttl", 3600))
    msg = f"{username}:{exp}".encode("utf-8")
    sig = hmac.new(bytes.fromhex(cfg["secret"]), msg, hashlib.sha256).hexdigest()
    name = base64.b64encode(username.encode("utf-8")).decode().rstrip("=")
    return f"{exp}.{sig}.{name}"


def token_user(cfg, token):
    """校验会话 token，返回用户名；无效返回 None。"""
    if not token:
        return None
    parts = token.split(".")
    if len(parts) != 3:
        return None
    try:
        exp = int(parts[0])
        pad = "=" * (-len(parts[2]) % 4)
        username = base64.b64decode(parts[2] + pad).decode("utf-8")
    except Exception:
        return None
    if exp < time.time():
        return None
    msg = f"{username}:{exp}".encode("utf-8")
    want = hmac.new(bytes.fromhex(cfg["secret"]), msg, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(parts[1], want):
        return None
    return username


# ---------------------------------------------------------------- 发布到 GitHub

PUBLISH_JSON = os.path.join(MANAGE_DIR, "publish.json")

BINARY_EXT = (".jpg", ".jpeg", ".png", ".gif", ".webp", ".ico", ".woff", ".woff2", ".ttf")


def read_publish_config():
    if not os.path.exists(PUBLISH_JSON):
        return None
    try:
        with open(PUBLISH_JSON, "r", encoding="utf-8") as f:
            cfg = json.load(f)
        if cfg.get("token") and cfg.get("owner") and cfg.get("repo"):
            return cfg
    except Exception as exc:
        print(f"[warn] publish.json 读取失败：{exc}")
    return None


def save_publish_config(cfg):
    with open(PUBLISH_JSON + ".tmp", "w", encoding="utf-8") as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)
    os.replace(PUBLISH_JSON + ".tmp", PUBLISH_JSON)


def github_api(cfg, path, method="GET", data=None):
    body = json.dumps(data).encode() if data is not None else None
    req = urllib.request.Request(
        "https://api.github.com" + path,
        data=body,
        method=method,
        headers={
            "Authorization": "Bearer " + cfg["token"],
            "Accept": "application/vnd.github+json",
            "User-Agent": "sonic-panel",
            "Content-Type": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.load(resp)


PAGES_INDEX = """<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="only light">
<meta name="theme-color" content="#7b9ec9">
<title>中国索尼克线下活动情报</title>
<link rel="icon" href="/pictures/favicon.ico" sizes="any">
<meta http-equiv="refresh" content="0; url=/events/main.html">
<style>html,body{background-color:#7b9ec9;margin:0}</style>
</head>
<body>
<p style="font:16px/1.6 sans-serif;color:#00103b;text-align:center;margin-top:40vh">
正在跳转…<a href="/events/main.html">如未跳转请点这里</a>
</p>
</body>
</html>
"""


def collect_pages_files():
    """把站点整理成 cf-pages 的文件清单：{相对路径: 二进制内容}"""
    files = {}

    events_dir = os.path.join(SITE_ROOT, "events")
    for name in sorted(os.listdir(events_dir)):
        if name.endswith(".html"):
            with open(os.path.join(events_dir, name), "rb") as f:
                files["events/" + name] = f.read()

    for rel, src in (
        ("js/app.js", os.path.join(SITE_ROOT, "js", "app.js")),
        ("style.css", os.path.join(SITE_ROOT, "style.css")),
        ("data/events.js", os.path.join(SITE_ROOT, "data", "events.js")),
    ):
        with open(src, "rb") as f:
            files[rel] = f.read()

    pic_dir = os.path.join(SITE_ROOT, "pictures")
    for name in sorted(os.listdir(pic_dir)):
        full = os.path.join(pic_dir, name)
        if os.path.isfile(full):
            with open(full, "rb") as f:
                files["pictures/" + name] = f.read()

    index = PAGES_INDEX.encode("utf-8")
    files["index.html"] = index
    files["404.html"] = index
    return files


def publish_site(cfg):
    """用 GitHub Trees API 一次性提交整个 cf-pages 目录。"""
    owner = cfg["owner"]
    repo = cfg["repo"]
    branch = cfg.get("branch") or "main"

    files = collect_pages_files()

    ref = github_api(cfg, f"/repos/{owner}/{repo}/git/ref/heads/{branch}")
    head_sha = ref["object"]["sha"]
    head_commit = github_api(cfg, f"/repos/{owner}/{repo}/git/commits/{head_sha}")
    base_tree = head_commit["tree"]["sha"]

    tree = []
    for rel, raw in files.items():
        item = {"path": "cf-pages/" + rel, "mode": "100644", "type": "blob"}
        if rel.lower().endswith(BINARY_EXT):
            item["content"] = base64.b64encode(raw).decode()
            item["encoding"] = "base64"
        else:
            item["content"] = raw.decode("utf-8", "replace")
        tree.append(item)

    new_tree = github_api(cfg, f"/repos/{owner}/{repo}/git/trees", "POST", {
        "base_tree": base_tree,
        "tree": tree,
    })

    stamp = time.strftime("%Y-%m-%d %H:%M")
    new_commit = github_api(cfg, f"/repos/{owner}/{repo}/git/commits", "POST", {
        "message": f"publish from admin panel {stamp}",
        "tree": new_tree["sha"],
        "parents": [head_sha],
    })

    github_api(cfg, f"/repos/{owner}/{repo}/git/refs/heads/{branch}", "PATCH", {
        "sha": new_commit["sha"],
        "force": False,
    })

    return {"files": len(files), "sha": new_commit["sha"][:7]}


# ---------------------------------------------------------------- 修改记录

AUDIT_LOG = os.path.join(SITE_ROOT, "data", "audit.log")
ACCESS_LOG = os.path.join(SITE_ROOT, "data", "access.log")
ACCESS_LOG_MAX = 5 * 1024 * 1024  # 单个日志文件上限 5MB


def audit(user, ip, action, detail=""):
    rec = {
        "time": time.strftime("%Y-%m-%dT%H:%M:%S"),
        "user": user or "-",
        "ip": ip or "-",
        "action": action,
        "detail": detail,
    }
    try:
        os.makedirs(os.path.dirname(AUDIT_LOG), exist_ok=True)
        with open(AUDIT_LOG, "a", encoding="utf-8") as f:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")
    except Exception as exc:
        print(f"[warn] 修改记录写入失败：{exc}")


def read_audit(limit=200):
    if not os.path.exists(AUDIT_LOG):
        return []
    items = []
    try:
        with open(AUDIT_LOG, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                try:
                    items.append(json.loads(line))
                except Exception:
                    continue
    except Exception as exc:
        print(f"[warn] 修改记录读取失败：{exc}")
        return []
    return items[-limit:][::-1]  # 最新的在前


# ---------------------------------------------------------------- 数据

JS_HEADER = """/* ============================================================
   中国索尼克线下活动情报 · 活动数据
   ------------------------------------------------------------
   此文件由管理后台（/menu.html）自动生成，也可以手工修改。
   手工改完记得同步 data/events.json，否则下次保存会被覆盖。

   字段说明
     id      唯一标识
     title   活动名称
     start   开始日期 YYYY-MM-DD
     end     结束日期，单日活动可省略
     city    城市（多城用「、」分隔）
     venue   活动地址 / 具体地点
     desc    活动简介
     image   海报路径，留空自动生成占位图
     links   相关链接 [{ label, url }]
     stage   "confirmed" 已确认档期；"tbd" 筹备中

   归类规则（按浏览器当天日期自动判断）
     已结束          → history.html  往期活动
     进行中 / 未开始 → main.html     即将开催 · 进行中
     stage: "tbd"    → futevent.html 筹备中 · 未来活动
   ============================================================ */

"""

ALLOWED_FIELDS = ("id", "title", "short", "series", "start", "end", "city",
                  "venue", "address", "transit", "desc", "image", "tags",
                  "links", "linkDesc", "stage", "category", "scale", "organizer", "ageLimit",
                  "hidden")

# 删除记录（回收站）：保留 30 天
DELETED_JSON = os.path.join(SITE_ROOT, "data", "deleted.json")
TRASH_DAYS = 30


def read_deleted():
    if not os.path.exists(DELETED_JSON):
        return []
    try:
        with open(DELETED_JSON, "r", encoding="utf-8") as f:
            data = json.load(f)
        return data if isinstance(data, list) else []
    except Exception:
        return []


def write_deleted(items):
    os.makedirs(os.path.dirname(DELETED_JSON), exist_ok=True)
    with open(DELETED_JSON + ".tmp", "w", encoding="utf-8") as f:
        json.dump(items, f, ensure_ascii=False, indent=2)
    os.replace(DELETED_JSON + ".tmp", DELETED_JSON)


def record_deletions(existing, new_events):
    """对比新旧数据，把被删掉的活动存进回收站。"""
    new_ids = {ev.get("id") for ev in new_events}
    gone = [ev for ev in existing if ev.get("id") not in new_ids]
    if not gone:
        return

    trash = read_deleted()
    stamp = time.strftime("%Y-%m-%dT%H:%M:%S")
    for ev in gone:
        trash.append({"deletedAt": stamp, "event": ev})
    write_deleted(trash)
    print(f"[trash] 记录 {len(gone)} 条删除")


def purge_deletions():
    """清掉超过 30 天的删除记录。"""
    trash = read_deleted()
    if not trash:
        return
    cutoff = time.time() - TRASH_DAYS * 86400
    kept = []
    for item in trash:
        try:
            ts = time.mktime(time.strptime(str(item.get("deletedAt")), "%Y-%m-%dT%H:%M:%S"))
        except Exception:
            ts = 0
        if ts >= cutoff:
            kept.append(item)
    if len(kept) != len(trash):
        write_deleted(kept)
        print(f"[trash] 清理 {len(trash) - len(kept)} 条过期记录")


def read_events():
    if not os.path.exists(DATA_JSON):
        return []
    try:
        with open(DATA_JSON, "r", encoding="utf-8") as f:
            data = json.load(f)
        return data if isinstance(data, list) else []
    except Exception as exc:
        print(f"[warn] events.json 读取失败：{exc}")
        return []


def write_events(events):
    os.makedirs(os.path.dirname(DATA_JSON), exist_ok=True)

    # 每次写入前留一份上一版，出问题能救回来
    if os.path.exists(DATA_JSON):
        try:
            shutil.copyfile(DATA_JSON, DATA_JSON + ".bak")
        except Exception as exc:
            print(f"[warn] 备份失败：{exc}")

    with open(DATA_JSON + ".tmp", "w", encoding="utf-8") as f:
        json.dump(events, f, ensure_ascii=False, indent=2)
    os.replace(DATA_JSON + ".tmp", DATA_JSON)

    body = json.dumps(events, ensure_ascii=False, indent=2)
    with open(DATA_JS + ".tmp", "w", encoding="utf-8") as f:
        f.write(JS_HEADER)
        f.write("const EVENTS = ")
        f.write(body)
        f.write(";\n")
    os.replace(DATA_JS + ".tmp", DATA_JS)


def normalize(raw):
    """只保留认识的字段，顺手补 id、规整类型。"""
    out = []
    for item in raw:
        if not isinstance(item, dict):
            continue
        ev = {}
        for key in ALLOWED_FIELDS:
            if key in item and item[key] not in (None, ""):
                ev[key] = item[key]
            elif key in item and key in ("image", "venue", "desc", "city", "start", "title"):
                ev[key] = item[key]
        title = str(ev.get("title", "")).strip()
        if not title:
            continue
        ev["title"] = title
        ev["id"] = str(ev.get("id") or "").strip() or "ev-" + secrets.token_hex(4)
        ev["start"] = str(ev.get("start", "")).strip()
        ev["end"] = str(ev.get("end", "")).strip()
        ev["stage"] = "tbd" if ev.get("stage") == "tbd" else "confirmed"
        ev["category"] = "fan" if ev.get("category") == "fan" else "official"
        ev.setdefault("image", "")
        ev.setdefault("city", "")
        ev.setdefault("venue", "")
        ev.setdefault("desc", "")
        if not isinstance(ev.get("links"), list):
            ev["links"] = []
        fixed_links = []
        for link in ev["links"]:
            if isinstance(link, dict) and link.get("url"):
                fixed_links.append({"label": str(link.get("label", "")).strip() or "链接",
                                    "url": str(link["url"]).strip()})
        ev["links"] = fixed_links
        out.append(ev)
    return out


# ---------------------------------------------------------------- HTTP

class Handler(SimpleHTTPRequestHandler):
    server_version = "SonicAdmin/1.0"

    def __init__(self, *args, **kwargs):
        # 兼容 Python 3.6：不支持 directory 参数，靠启动时 os.chdir 到站点根目录
        super().__init__(*args, **kwargs)

    # -- 工具
    def json_reply(self, code, payload, extra_headers=None):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        for key, value in (extra_headers or {}).items():
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(body)

    def read_json_body(self):
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            return None
        if length <= 0 or length > 4 * 1024 * 1024:
            return None
        try:
            return json.loads(self.rfile.read(length).decode("utf-8"))
        except Exception:
            return None

    def cookie_token(self):
        raw = self.headers.get("Cookie") or ""
        for part in raw.split(";"):
            if "=" in part:
                name, value = part.split("=", 1)
                if name.strip() == "sonic_session":
                    return value.strip()
        return ""

    def current_user(self):
        return token_user(CONFIG, self.cookie_token())

    def is_logged_in(self):
        return self.current_user() is not None

    def client_ip(self):
        xff = self.headers.get("X-Forwarded-For")
        if xff:
            return xff.split(",")[0].strip()
        return self.client_address[0]

    def require_login(self):
        if not self.is_logged_in():
            self.json_reply(401, {"ok": False, "error": "未登录或登录已过期"})
            return False
        return True

    def require_admin(self):
        if not self.require_login():
            return False
        user = find_user(self.current_user())
        if not user or user.get("role") not in ("admin", "superadmin"):
            self.json_reply(403, {"ok": False, "error": "只有管理员能做这个操作"})
            return False
        return True

    def require_superadmin(self):
        if not self.require_login():
            return False
        user = find_user(self.current_user())
        if not user or user.get("role") != "superadmin":
            self.json_reply(403, {"ok": False, "error": "只有超级管理员能做这个操作"})
            return False
        return True

    def static_allowed(self, path):
        rel = path.lstrip("/").replace("\\", "/")
        if rel == "" :
            return True
        if rel.lower().endswith(".py"):
            return False
        if os.path.basename(rel) in BLOCKED_NAMES:
            return False
        for prefix in BLOCKED_PREFIXES:
            if rel.startswith(prefix):
                return False
        return True

    def log_message(self, fmt, *args):
        if self.path.startswith("/api/"):
            sys.stderr.write("[api] %s\n" % (fmt % args))

    def send_response(self, code, message=None):
        # 记住状态码，等请求结束再统一写访问日志
        self._code = getattr(code, "value", code)
        super().send_response(code, message)

    def finish(self):
        """请求结束时写一行访问日志：时间、来源 IP、请求、状态码、耗时。"""
        try:
            cost = "%dms" % int((time.time() - getattr(self, "_t0", time.time())) * 1000)
            line = "\t".join([
                time.strftime("%Y-%m-%dT%H:%M:%S"),
                self.client_ip(),
                "%s %s" % (self.command or "-", self.path or "-"),
                str(getattr(self, "_code", "-")),
                cost,
            ])
            with open(ACCESS_LOG, "a", encoding="utf-8") as f:
                f.write(line + "\n")
            if os.path.getsize(ACCESS_LOG) > ACCESS_LOG_MAX:
                os.replace(ACCESS_LOG, ACCESS_LOG + ".1")
        except Exception:
            pass
        super().finish()

    def end_headers(self):
        # 页面、脚本、样式一律不缓存，改完刷新就能看到最新版
        path = urlparse(self.path).path
        if path.endswith((".html", ".js", ".css")) or path == "/":
            self.send_header("Cache-Control", "no-store, must-revalidate")
            self.send_header("Pragma", "no-cache")
        super().end_headers()

    # -- GET
    def do_GET(self):
        self._t0 = time.time()
        path = urlparse(self.path).path

        if path == "/":
            self.send_response(302)
            self.send_header("Location", "/events/main")
            self.end_headers()
            return

        if path.startswith("/api/"):
            if path == "/api/session":
                current = self.current_user()
                me = find_user(current) if current else None
                self.json_reply(200, {
                    "ok": True,
                    "loggedIn": me is not None,
                    "username": me["username"] if me else "",
                    "role": me.get("role", "editor") if me else "",
                    "mustChangePassword": bool(CONFIG.get("must_change_password")),
                })
                return
            if path == "/api/users":
                if not self.require_superadmin():
                    return
                items = [{
                    "username": u.get("username"),
                    "role": u.get("role", "editor"),
                    "approved": bool(u.get("approved")),
                    "created": time.strftime(
                        "%Y-%m-%dT%H:%M:%S",
                        time.localtime(u.get("created") or 0),
                    ),
                } for u in USERS]
                self.json_reply(200, {"ok": True, "items": items})
                return
            if path == "/api/audit":
                if not self.require_login():
                    return
                self.json_reply(200, {"ok": True, "items": read_audit(200)})
                return
            if path == "/api/events":
                if not self.require_login():
                    return
                self.json_reply(200, {"ok": True, "events": read_events()})
                return
            if path == "/api/deleted":
                if not self.require_login():
                    return
                self.json_reply(200, {
                    "ok": True,
                    "items": read_deleted(),
                    "days": TRASH_DAYS,
                })
                return
            self.json_reply(404, {"ok": False, "error": "接口不存在"})
            return

        # 隐藏 .html：/events/main.html → 301 → /events/main
        if path.endswith(".html"):
            target = path[:-5]
            query = urlparse(self.path).query
            if query:
                target += "?" + query
            self.send_response(302)
            self.send_header("Location", target)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return

        # 无扩展名的地址补回 .html 再交给静态文件服务
        if not os.path.splitext(path)[1]:
            candidate = path.rstrip("/") + ".html"
            disk = os.path.join(SITE_ROOT, candidate.lstrip("/"))
            if os.path.isfile(disk):
                self.path = candidate

        if not self.static_allowed(path):
            self.send_error(403, "Forbidden")
            return

        super().do_GET()

    # -- POST
    def do_POST(self):
        self._t0 = time.time()
        path = urlparse(self.path).path
        payload = self.read_json_body()

        if path == "/api/login":
            return self.handle_login(payload)
        if path == "/api/register":
            return self.handle_register(payload)
        if path == "/api/logout":
            self.json_reply(200, {"ok": True}, {"Set-Cookie": "sonic_session=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax"})
            return
        if path == "/api/events":
            if not self.require_login():
                return
            if isinstance(payload, list):
                payload = {"events": payload}
            if not isinstance(payload, dict) or not isinstance(payload.get("events"), list):
                self.json_reply(400, {"ok": False, "error": "数据格式不正确"})
                return
            events = normalize(payload["events"])
            existing = read_events()
            # 防止「数组是空的」这类客户端 bug 把整站数据清空
            if not events and existing and not payload.get("allowEmpty"):
                self.json_reply(400, {
                    "ok": False,
                    "error": f"拒绝保存空列表：服务器上还有 {len(existing)} 条活动。请刷新后重试。",
                })
                return
            record_deletions(existing, events)
            purge_deletions()
            write_events(events)
            audit(self.current_user(), self.client_ip(), "保存活动",
                  f"{len(existing)} 条 → {len(events)} 条")
            self.json_reply(200, {"ok": True, "count": len(events)})
            return
        if path == "/api/password":
            if not self.require_login():
                return
            self.handle_password(payload)
            return
        if path == "/api/rebuild":
            if not self.require_login():
                return
            self.handle_rebuild()
            return
        if path == "/api/upload":
            if not self.require_login():
                return
            self.handle_upload(payload)
            return
        if path == "/api/restore":
            if not self.require_login():
                return
            self.handle_restore(payload)
            return
        if path == "/api/publish":
            if not self.require_superadmin():
                return
            self.handle_publish(payload)
            return
        if path == "/api/approve":
            if not self.require_superadmin():
                return
            self.handle_approve(payload)
            return
        if path == "/api/reject":
            if not self.require_superadmin():
                return
            self.handle_reject(payload)
            return

        self.json_reply(404, {"ok": False, "error": "接口不存在"})

    # -- 具体接口
    def handle_login(self, payload):
        ip = self.client_ip()
        count, until = _fails.get(ip, [0, 0])
        if until and time.time() < until:
            self.json_reply(429, {"ok": False, "error": f"尝试次数过多，请 {int(until - time.time())} 秒后再试"})
            return

        if not isinstance(payload, dict):
            self.json_reply(400, {"ok": False, "error": "请求格式不正确"})
            return

        username = str(payload.get("username") or "").strip()
        password = str(payload.get("password") or "")
        user = find_user(username)

        if not user or not check_password(user, password):
            count += 1
            until = time.time() + LOGIN_LOCK_SECONDS if count >= LOGIN_MAX_FAILS else 0
            _fails[ip] = [count, until]
            audit(username or "-", ip, "登录失败", "账号或密码不正确")
            self.json_reply(401, {"ok": False, "error": "账号或密码不正确"})
            return

        if not user.get("approved"):
            audit(user["username"], ip, "登录被拒", "账号待审核")
            self.json_reply(403, {"ok": False, "error": "账号还在等待管理员审核，暂时不能登录"})
            return

        _fails.pop(ip, None)
        token = make_token(CONFIG, user["username"])
        audit(user["username"], ip, "登录", "")
        self.json_reply(200, {
            "ok": True,
            "username": user["username"],
            "role": user.get("role", "editor"),
        }, {
            "Set-Cookie": f"sonic_session={token}; Path=/; Max-Age={CONFIG.get('session_ttl', 3600)}; HttpOnly; SameSite=Lax"
        })

    def handle_register(self, payload):
        if not isinstance(payload, dict):
            self.json_reply(400, {"ok": False, "error": "请求格式不正确"})
            return

        username = str(payload.get("username") or "").strip()
        password = str(payload.get("password") or "")

        if not (2 <= len(username) <= 20):
            self.json_reply(400, {"ok": False, "error": "名称长度需在 2–20 个字符之间"})
            return
        if not re.match(r"^[\w\u4e00-\u9fa5\-]+$", username):
            self.json_reply(400, {"ok": False, "error": "名称只能用中英文、数字、下划线或短横线"})
            return
        if len(password) < 6:
            self.json_reply(400, {"ok": False, "error": "密码至少 6 位"})
            return
        if find_user(username):
            self.json_reply(409, {"ok": False, "error": "这个名称已经被注册了"})
            return

        salt = secrets.token_hex(16)
        USERS.append({
            "username": username,
            "salt": salt,
            "password_hash": hash_password(password, salt),
            "approved": False,
            "role": "editor",
            "created": time.time(),
        })
        save_users(USERS)
        audit(username, self.client_ip(), "注册账号", "待审核")
        self.json_reply(200, {
            "ok": True,
            "username": username,
            "pending": True,
            "message": "注册成功，等待管理员审核后才能登录。",
        })

    def handle_password(self, payload):
        if not isinstance(payload, dict):
            self.json_reply(400, {"ok": False, "error": "请求格式不正确"})
            return

        username = self.current_user()
        user = find_user(username)
        if not user:
            self.json_reply(401, {"ok": False, "error": "请先登录"})
            return

        old = str(payload.get("old") or "")
        new = str(payload.get("new") or "")

        if not check_password(user, old):
            self.json_reply(400, {"ok": False, "error": "原密码不正确"})
            return
        if len(new) < 6:
            self.json_reply(400, {"ok": False, "error": "新密码至少 6 位"})
            return

        salt = secrets.token_hex(16)
        user["salt"] = salt
        user["password_hash"] = hash_password(new, salt)
        save_users(USERS)

        CONFIG["secret"] = secrets.token_hex(32)  # 让其他会话失效
        save_config(CONFIG)
        audit(username, self.client_ip(), "修改密码", "")
        self.json_reply(200, {"ok": True})

    def handle_publish(self, payload):
        """把当前站点提交到 GitHub，Cloudflare Pages 会自动部署。"""
        cfg = read_publish_config()
        if not cfg:
            self.json_reply(400, {
                "ok": False,
                "error": "还没配置发布信息（manage/publish.json）",
            })
            return
        try:
            result = publish_site(cfg)
        except Exception as exc:
            print(f"[publish] 失败：{exc}")
            self.json_reply(500, {"ok": False, "error": f"发布失败：{exc}"})
            return
        audit(self.current_user(), self.client_ip(), "发布到线上",
              f"{result['files']} 个文件 {result['sha']}")
        self.json_reply(200, {
            "ok": True,
            "files": result["files"],
            "sha": result["sha"],
        })

    def handle_approve(self, payload):
        username = str((payload or {}).get("username") or "").strip()
        user = find_user(username)
        if not user:
            self.json_reply(404, {"ok": False, "error": "找不到这个账号"})
            return
        user["approved"] = True
        save_users(USERS)
        audit(self.current_user(), self.client_ip(), "通过审核", username)
        self.json_reply(200, {"ok": True})

    def handle_reject(self, payload):
        username = str((payload or {}).get("username") or "").strip()
        user = find_user(username)
        if not user:
            self.json_reply(404, {"ok": False, "error": "找不到这个账号"})
            return
        if user.get("role") == "superadmin":
            self.json_reply(400, {"ok": False, "error": "不能删除超级管理员账号"})
            return

        me = find_user(self.current_user())

        if user.get("approved"):
            # 已通过的账号：删除即为「销号」，只有超级管理员能做
            if not me or me.get("role") != "superadmin":
                self.json_reply(403, {"ok": False, "error": "只有超级管理员可以销号"})
                return
            action = "销号"
        else:
            # 待审核的账号：拒绝注册申请
            if not me or me.get("role") not in ("admin", "superadmin"):
                self.json_reply(403, {"ok": False, "error": "没有权限"})
                return
            action = "拒绝注册"

        USERS.remove(user)
        save_users(USERS)
        audit(self.current_user(), self.client_ip(), action, username)
        self.json_reply(200, {"ok": True, "action": action})

    def handle_restore(self, payload):
        """从删除记录里恢复一条活动。"""
        if not isinstance(payload, dict):
            self.json_reply(400, {"ok": False, "error": "请求格式不正确"})
            return
        try:
            index = int(payload.get("index"))
        except (TypeError, ValueError):
            self.json_reply(400, {"ok": False, "error": "参数不正确"})
            return

        trash = read_deleted()
        if index < 0 or index >= len(trash):
            self.json_reply(404, {"ok": False, "error": "这条记录已经不在回收站里了"})
            return

        item = trash.pop(index)
        ev = dict(item.get("event") or {})

        events = read_events()
        if ev.get("id") in {e.get("id") for e in events}:
            ev["id"] = "ev-" + secrets.token_hex(4)
        events.append(ev)

        write_events(normalize(events))
        write_deleted(trash)
        audit(self.current_user(), self.client_ip(), "恢复活动", str(ev.get("title") or ""))
        self.json_reply(200, {"ok": True, "count": len(events), "title": ev.get("title")})

    def handle_upload(self, payload):
        """接收前端传来的 base64 图片，存到 pictures/ 下，返回相对路径。"""
        if not isinstance(payload, dict):
            self.json_reply(400, {"ok": False, "error": "请求格式不正确"})
            return

        data = str(payload.get("data") or "")
        name = str(payload.get("name") or "upload")
        m = re.match(r"^data:image/(png|jpeg|jpg|gif|webp);base64,(.+)$", data, re.S)
        if not m:
            self.json_reply(400, {"ok": False, "error": "只支持 png / jpg / gif / webp"})
            return

        try:
            raw = base64.b64decode(m.group(2), validate=True)
        except Exception:
            self.json_reply(400, {"ok": False, "error": "图片数据损坏"})
            return

        if len(raw) > 8 * 1024 * 1024:
            self.json_reply(400, {"ok": False, "error": "图片太大，上限 8MB"})
            return

        ext = "jpg" if m.group(1) in ("jpeg", "jpg") else m.group(1)
        stem = re.sub(r"[^\w\-]+", "_", os.path.splitext(name)[0])[:40].strip("_") or "upload"
        filename = f"{stem}-{secrets.token_hex(2)}.{ext}"

        pic_dir = os.path.join(ROOT, "pictures")
        os.makedirs(pic_dir, exist_ok=True)
        with open(os.path.join(pic_dir, filename), "wb") as f:
            f.write(raw)

        self.json_reply(200, {"ok": True, "path": "pictures/" + filename, "size": len(raw)})
        audit(self.current_user(), self.client_ip(), "导入图片", filename)

    def handle_rebuild(self):
        script = os.path.join(ROOT, "tools", "build-standalone.ps1")
        if not os.path.exists(script):
            self.json_reply(500, {"ok": False, "error": "找不到打包脚本"})
            return
        try:
            proc = subprocess.run(
                ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script],
                stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=120,
            )
            out = (proc.stdout or b"").decode("utf-8", "replace")
            err = (proc.stderr or b"").decode("utf-8", "replace")
            self.json_reply(200 if proc.returncode == 0 else 500,
                            {"ok": proc.returncode == 0, "output": out.strip(), "error": err.strip()})
        except Exception as exc:
            self.json_reply(500, {"ok": False, "error": str(exc)})


def main():
    global PORT

    # 兼容 Python 3.6：静态文件服务依赖工作目录
    try:
        os.chdir(SITE_ROOT)
    except Exception:
        pass

    server = None
    for candidate in range(PORT, PORT + 10):
        try:
            server = ThreadingHTTPServer((HOST, candidate), Handler)
            PORT = candidate
            break
        except OSError:
            continue

    if server is None:
        print("端口被占用，启动失败。请关掉占用 8765-8774 的程序后重试。")
        return

    print("=" * 52)
    print("  中国索尼克线下活动情报 · 管理后台")
    print("=" * 52)
    print(f"  前台  http://{HOST}:{PORT}/events/main.html")
    print(f"  后台  http://{HOST}:{PORT}/manage/menu.html")
    print(f"  账号  {CONFIG['username']}")
    if CONFIG.get("must_change_password"):
        print(f"  密码  {DEFAULT_PASSWORD}   （首次登录，请尽快修改）")
    else:
        print("  密码  已自定义")
    print("  按 Ctrl+C 停止服务")
    print("=" * 52)

    if "--no-browser" not in sys.argv:
        try:
            import threading
            import webbrowser
            threading.Timer(1.2, lambda: webbrowser.open(f"http://{HOST}:{PORT}/manage/menu.html")).start()
        except Exception:
            pass

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n已停止。")


if __name__ == "__main__":
    main()
