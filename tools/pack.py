"""打包站点用于上传到服务器。

Windows 自带的 tar(bsdtar) 生成的包 Linux 有时解不开，
这里用 Python 的 tarfile 生成标准格式。
"""

import os
import sys
import tarfile

ROOT = r"D:\Users\Noth\Documents\deepseek-harness\default-workspace\ChinaSonicEvent"
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.environ.get("TEMP", "."), "site.tar.gz")

SKIP_DIRS = {"__pycache__", "data", ".git", "standalone", "cf-pages"}
SKIP_FILES = {"users.json", "admin-config.json", "publish.json"}
SKIP_EXT = {".bak", ".tmp", ".zip"}


def main():
    count = 0
    with tarfile.open(OUT, "w:gz", format=tarfile.GNU_FORMAT) as tar:
        for dirpath, dirnames, filenames in os.walk(ROOT):
            dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]

            for name in filenames:
                if name in SKIP_FILES:
                    continue
                if os.path.splitext(name)[1].lower() in SKIP_EXT:
                    continue

                full = os.path.join(dirpath, name)
                rel = os.path.relpath(full, ROOT).replace(os.sep, "/")
                tar.add(full, arcname="./" + rel)
                count += 1

    size = os.path.getsize(OUT)
    print("packed %d files -> %s (%.2f MB)" % (count, OUT, size / 1024 / 1024))


if __name__ == "__main__":
    main()
