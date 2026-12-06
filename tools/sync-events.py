"""把 data/events.json 同步成 data/events.js（前台读的那份）。

后台保存时会同时写这两个文件；如果数据是从别处拷来的（比如从服务器拉），
就靠这个脚本把数据重新灌进 events.js，避免两边不一致。
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "manage"))

import server  # noqa: E402

events = server.read_events()
server.write_events(events)
print("synced %d events -> data/events.js" % len(events))
