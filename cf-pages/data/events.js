/* ============================================================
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

const EVENTS = [
  {
    "id": "ev-d6f6641f",
    "title": "上海Sonic Only刺猬索尼克同人展",
    "series": "同人展",
    "start": "2024-06-23",
    "city": "上海",
    "venue": "黄浦区西藏南路1号 上海大世界 3楼中国盒子",
    "desc": "首届Sonic Only，将在上海举办！\nSO是由民间爱好者组织的索尼克同人主题展会，为粉丝群体提供聚会机会及作品交流平台。\n游客群号：176988559",
    "image": "pictures/684e5855fff7716f8328e7590b623982-ea37.webp",
    "tags": [
      "SonicOnly"
    ],
    "links": [
      {
        "label": "allcpp.cn",
        "url": "https://www.allcpp.cn/allcpp/event/event.do?event=2665"
      }
    ],
    "linkDesc": "cpp活动链接",
    "stage": "confirmed",
    "category": "fan",
    "hidden": false,
    "end": ""
  },
  {
    "id": "ev-b7fdb446",
    "title": "北京Sonic Only2 刺猬索尼克同人展",
    "series": "同人展",
    "start": "2025-07-19",
    "city": "北京",
    "venue": "丰台区南中轴路东侧北京大红门国际会展中心",
    "desc": "第二届Sonic Only来到北京，主题角色是塔尔斯！\nSO是由民间爱好者组织的索尼克同人主题展会，为粉丝群体提供聚会机会及作品交流平台。\n游客群号：176988559",
    "image": "pictures/03862c2a-1483-401b-87e3-a92ace1b2309-26bf.webp",
    "tags": [
      "SonicOnly"
    ],
    "links": [
      {
        "label": "allcpp.cn",
        "url": "https://www.allcpp.cn/allcpp/event/event.do?event=5204"
      }
    ],
    "linkDesc": "cpp活动链接",
    "stage": "confirmed",
    "category": "fan",
    "hidden": false,
    "end": ""
  },
  {
    "id": "ev-e564c795",
    "title": "北京索尼克茶会2.0sonic party",
    "series": "茶会",
    "start": "2026-07-18",
    "city": "北京",
    "venue": "朝阳区伍贰咖啡",
    "desc": "大家新年好，北京索尼克茶会2.0已定档\n活动合同完整店家执照合格，有几十场only/茶会活动的制作合作经验，请大家放心\n游客群：647876872",
    "image": "pictures/73094a18-6c99-42d2-ba84-836a80d713bf-50ba.webp",
    "tags": [
      "特色餐饮活动"
    ],
    "links": [
      {
        "label": "allcpp.cn",
        "url": "https://www.allcpp.cn/allcpp/event/event.do?event=6099"
      }
    ],
    "linkDesc": "cpp活动链接",
    "stage": "confirmed",
    "category": "fan",
    "hidden": false,
    "end": ""
  },
  {
    "id": "ev-22c5cb33",
    "title": "广州Sonic Only3 刺猬索尼克同人展",
    "series": "同人展",
    "start": "2026-07-25",
    "end": "2026-07-26",
    "city": "广东 | 广州",
    "venue": "荔湾区健康方舟会议会展中心",
    "desc": "第三届Sonic Only降临广州，主题角色是纳克鲁斯！\nSO是由民间爱好者组织的索尼克同人主题展会，为粉丝群体提供聚会机会及作品交流平台。\n游客群号：176988559",
    "image": "pictures/ae799d79-8518-4e98-abc3-868c5c58e470-5bc9.webp",
    "tags": [
      "SonicOnly"
    ],
    "links": [
      {
        "label": "allcpp.cn",
        "url": "https://www.allcpp.cn/allcpp/event/event.do?event=6758"
      }
    ],
    "linkDesc": "cpp活动链接",
    "stage": "confirmed",
    "category": "fan",
    "hidden": false
  },
  {
    "id": "ev-c52a4eab",
    "title": "北京索尼克茶会",
    "series": "茶会",
    "start": "2025-11-05",
    "city": "北京",
    "venue": "朝阳区伍贰咖啡",
    "desc": "金秋送爽，正是出游的好日子，索尼克一行人踏上了前往秋游地点的路上，到了地点后 大家发现先一步到场的大蓝躺在了地上，你能够解谜出来杀死索尼克的人是谁吗？凶手就在到场的角色里！",
    "image": "pictures/d94a76ed-ebd1-4e1f-8fc5-370a240d4a3f-bd28.webp",
    "tags": [
      "索尼克茶会"
    ],
    "links": [
      {
        "label": "allcpp.cn",
        "url": "https://www.allcpp.cn/allcpp/event/event.do?event=4864"
      }
    ],
    "linkDesc": "cpp活动链接",
    "stage": "confirmed",
    "category": "fan",
    "hidden": false,
    "end": ""
  },
  {
    "id": "ev-c883ed57",
    "title": "浙江杭州黑青cafe",
    "series": "茶会",
    "start": "2026-08-09",
    "city": "浙江 | 杭州",
    "venue": "拱墅区上塘街道舟山东路221号",
    "desc": "内含随票物料、部分官摊制品一览，套餐，活动安排等！更多详情见图！欢迎您的加入！！🖤💙\n游客群：970521393",
    "image": "pictures/pic-31f16758.webp",
    "tags": [],
    "links": [
      {
        "label": "xiaohongshu.com",
        "url": "https://www.xiaohongshu.com/explore/6a30fcba000000000f016e04?xsec_token=ABWdYDaoPHijIUWOSdyLxltvinXsfY3xEQKuI8uZFeKOo=&xsec_source=pc_search"
      }
    ],
    "linkDesc": "小红书链接",
    "stage": "confirmed",
    "category": "fan",
    "hidden": false,
    "end": ""
  },
  {
    "id": "ev-b76613aa",
    "title": "《刺猬索尼克》CINITY粉丝观影会",
    "start": "2025-01-11",
    "city": "福建 | 厦门",
    "venue": "厦门3号CINITY特效厅",
    "desc": "",
    "image": "pictures/pic-dc4455a4.webp",
    "tags": [
      "观影会"
    ],
    "links": [],
    "stage": "confirmed",
    "category": "official",
    "hidden": false,
    "end": ""
  },
  {
    "id": "ev-5baddc39",
    "title": "SONIC Official Fan Meeting Tour 2024－25",
    "series": "见面会",
    "start": "2024-11-23",
    "city": "台湾 | 新北",
    "venue": "板桥区府中路29-2号3楼",
    "desc": "⚡「SONIC Official Fan Meeting Tour 2024－25」⚡ 广受粉丝好评的索尼克粉丝见面会来了🥳🥳 这次索尼克官方粉丝见面会上 我们邀请来索尼克开发者团队的 「中村俊」先生及「星野一幸」先生来与大家见面！",
    "image": "pictures/IMG_3686-fe44.webp",
    "tags": [
      "见面会"
    ],
    "links": [
      {
        "label": "facebook.com",
        "url": "https://www.facebook.com/share/1A3ijbALqB/?mibextid=WC7FNe"
      }
    ],
    "linkDesc": "官方公告",
    "stage": "confirmed",
    "category": "official",
    "hidden": false,
    "end": ""
  },
  {
    "id": "ev-c0aa0c02",
    "title": "Sonic 35th Fan Meeting Tour 2026 in HONG KONG",
    "series": "见面会",
    "start": "2026-03-28",
    "city": "香港",
    "venue": "上半场：中国香港启德帝盛酒店 G/F宴会厅（香港九龙启德承启道43号）   下半场：Joypolis Sports Hong Kong「饿虎藏龙」餐厅（中国香港九龙城启德体育园运动健康中心四楼）",
    "desc": "为庆祝索尼克迎来 35 周年，同时感谢各位粉丝一直以来的支持， 我们决定展开巡回亚洲 7 大城市的粉丝见面会，并将首先来到香港！   我们将于3月28日(六)，举办香港地区首场官方索尼克粉丝见面会——  ˙⋆✮💙「Sonic 35th Fan Meeting Tour 2026 in HONG KONG」💙✮⋆˙    上半场活动将与索尼克团队成员进行访谈，与大家分享过去系列作品的开发点滴。 而下半场除了有与索尼克的互动见面会外，更准备了抽奖活动及签名会等丰富内容， 让各位粉丝能与开发团队近距离交流，享受这段特别的时光！",
    "image": "pictures/IMG_3688-f13b.webp",
    "tags": [
      "见面会"
    ],
    "links": [
      {
        "label": "facebook.com",
        "url": "https://www.facebook.com/share/1JL4zcFSju/?mibextid=WC7FNe"
      }
    ],
    "linkDesc": "官方公告",
    "stage": "confirmed",
    "category": "official",
    "hidden": false,
    "end": ""
  },
  {
    "id": "ev-ea6206ef",
    "title": "Sonic official fan meeting in Taipei 2024",
    "series": "见面会",
    "start": "2024-02-24",
    "city": "台湾 | 台北",
    "venue": "",
    "desc": "⚡「Sonic official fan meeting in Taipei」⚡  广受粉丝好评的索尼克粉丝见面会来了🥳🥳 今年我们更是过扩大活动规模，本次的活动预计邀请60玩家和索尼克，以及喜欢索尼克的粉丝们一起热闹相聚🎉",
    "image": "pictures/IMG_3687-7d30.webp",
    "tags": [
      "见面会"
    ],
    "links": [
      {
        "label": "facebook.com",
        "url": "https://www.facebook.com/share/1Kc7LmRnx6/?mibextid=WC7FNe"
      }
    ],
    "linkDesc": "官方公告",
    "stage": "confirmed",
    "category": "official",
    "hidden": false,
    "end": ""
  },
  {
    "id": "ev-cfe08239",
    "title": "SONIC 35th Official Fan Meeting Tour in TAIPEI",
    "series": "见面会",
    "start": "2026-07-18",
    "city": "台湾 | 台北",
    "venue": "中山區南京東路三段 28 號 B1典空間",
    "desc": "索尼克 35 周年粉丝见面会 台北场正式开放报名！ 为庆祝索尼克迎来 35 周年， 索尼克正展开巡回亚洲 7 地的粉丝见面会； 而在这个 7 月，索尼克即将与各位台湾的粉丝见面！ ／ 官方粉丝见面会 in 台北 「SONIC 35th Official Fan Meeting Tour in TAIPEI」 现已正式开放报名 ＼ 《索尼克》创意总监星野一幸先生， 以及《索尼克》系列音乐总监大谷智哉先生将亲临现场， 与大家分享珍贵的开发秘辛及各种限定内容！ 同时亦正募集大家想向制作团队提问的问题！",
    "image": "pictures/IMG_3689-2e75.webp",
    "tags": [
      "见面会"
    ],
    "links": [
      {
        "label": "facebook.com",
        "url": "https://www.facebook.com/share/1Dq2S2REmL/?mibextid=WC7FNe"
      }
    ],
    "linkDesc": "官方公告",
    "stage": "confirmed",
    "category": "official",
    "hidden": false,
    "end": ""
  },
  {
    "id": "ev-28798913",
    "title": "Sonic official fan meeting in Taipei 2023",
    "series": "见面会",
    "start": "2023-03-18",
    "city": "台湾 | 台北",
    "venue": "",
    "desc": "嗨～你3/18有约吗？ 🥳 如果没有的话要不要一起参加索尼克粉丝见面会呢？  索尼克诚挚邀请你参加❤️「Sonic official fan meeting in Taipei」❤️",
    "image": "pictures/IMG_3690-953d.webp",
    "tags": [
      "见面会"
    ],
    "links": [
      {
        "label": "facebook.com",
        "url": "https://www.facebook.com/share/1Jdmy4tuTd/?mibextid=WC7FNe"
      }
    ],
    "linkDesc": "官方公告",
    "stage": "confirmed",
    "category": "official",
    "hidden": false,
    "end": ""
  },
  {
    "id": "ev-ede3afe7",
    "title": "SonicSweetAdventure索尼克甜蜜大冒险茶会",
    "series": "茶会",
    "start": "2026-01-25",
    "city": "江苏 | 南京",
    "venue": "玄武区中山门大街9号紫金坊广场",
    "desc": "不仅有独具特色的十款角色印象甜品还有饮料，还有大家都喜欢的茶会大立绘的各种制品，现场活动福利多多！一定要来玩哦！\nps.茶会因为食品安全问题仅限18岁以上的成年人参加，请谅解！",
    "image": "pictures/174b26cc-7aaa-490e-be4d-c4751a602ffe-33aa.webp",
    "tags": [
      "抹茶奶昔"
    ],
    "links": [
      {
        "label": "allcpp.cn",
        "url": "https://www.allcpp.cn/allcpp/event/event.do?event=5830"
      }
    ],
    "linkDesc": "cpp活动链接",
    "stage": "confirmed",
    "category": "fan",
    "hidden": true,
    "end": ""
  },
  {
    "id": "ev-094b07c1",
    "title": "北京SEGA Only",
    "series": "同人展",
    "start": "2025-07-20",
    "city": "北京",
    "venue": "丰台区南中轴路东侧北京大红门国际会展中心",
    "desc": "世嘉旗下IP的粉丝聚会，内含摊位、舞台活动、DJ等环节\n游客群：776957135",
    "image": "",
    "tags": [
      "SEGAonly"
    ],
    "links": [],
    "stage": "confirmed",
    "category": "fan",
    "hidden": false,
    "end": ""
  }
];
