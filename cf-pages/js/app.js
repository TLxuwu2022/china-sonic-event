/* ============================================================
   中国索尼克线下活动情报 · 渲染逻辑
   ------------------------------------------------------------
   三个页面共用这一个脚本，靠 <body data-page="…"> 区分：
     holding  → 即将开催 · 进行中
     future   → 筹备中 · 未来活动
     history  → 已结束 · 往期活动
   输出结构与原版页面完全一致（.main > .content-container），
   所以视觉不变，只是内容由 data/events.js 生成。
   ============================================================ */
(function () {
  "use strict";

  /* 索尼克剪影，用于没有海报时的自动占位图 */
  var SONIC_ICON = "data:image/png;base64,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";

  var PAGE = document.body.getAttribute("data-page") || "holding";
  var TARGET = document.getElementById("event-list");

  /* ---------- 页头筛选状态 ----------
     category: all / official / fan
     year:     all / 2024 …
     month:    all / 01 … 12 */
  var FILTER_KEY = "sonic-head-filter";
  var filters = { category: "all", year: "all", month: "all", q: "" };

  try {
    var savedFilters = JSON.parse(localStorage.getItem(FILTER_KEY) || "null");
    if (savedFilters && typeof savedFilters === "object") {
      filters.category = savedFilters.category || "all";
      filters.year = savedFilters.year || "all";
      filters.month = savedFilters.month || "all";
      filters.q = savedFilters.q || "";
    }
  } catch (e) { /* localStorage 不可用就算了 */ }

  function saveFilters() {
    try { localStorage.setItem(FILTER_KEY, JSON.stringify(filters)); } catch (e) {}
  }

  function isFiltered() {
    return filters.category !== "all" || filters.year !== "all" ||
      filters.month !== "all" || filters.q !== "";
  }

  function matchesFilters(ev) {
    if (filters.category !== "all") {
      var cat = ev.category === "fan" ? "fan" : "official";
      if (cat !== filters.category) return false;
    }
    if (filters.year !== "all" || filters.month !== "all") {
      if (!ev.start) return false;
      if (filters.year !== "all" && ev.start.slice(0, 4) !== filters.year) return false;
      if (filters.month !== "all" && ev.start.slice(5, 7) !== filters.month) return false;
    }
    if (filters.q) {
      var hay = [
        ev.title, ev.short, ev.series, ev.city, ev.venue, ev.desc,
        (ev.tags || []).join(" "), (ev.links || []).map(function (l) { return l.label; }).join(" ")
      ].join(" ").toLowerCase();
      if (hay.indexOf(filters.q.toLowerCase()) < 0) return false;
    }
    return true;
  }

  /* ---------- 小工具 ---------- */

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function statusOf(ev) {
    if (ev.stage === "tbd" || !ev.start) return "tbd";
    var today = todayKey();
    var end = ev.end || ev.start;
    if (today < ev.start) return "upcoming";
    if (today > end) return "past";
    return "ongoing";
  }

  function cnDate(iso) {
    var p = iso.split("-");
    return Number(p[0]) + "年" + Number(p[1]) + "月" + Number(p[2]) + "日";
  }

  function dateLine(ev) {
    if (!ev.start) return "待公布";
    var end = ev.end || ev.start;
    if (end === ev.start) return cnDate(ev.start);
    var a = cnDate(ev.start);
    var b = cnDate(end);
    if (ev.start.slice(0, 4) === end.slice(0, 4)) b = b.replace(/^\d{4}年/, "");
    return a + " – " + b;
  }

  function placeLine(ev) {
    var parts = [];
    if (ev.city) parts.push(ev.city);
    if (ev.venue) parts.push(ev.venue);
    return parts.length ? parts.join("｜") : "待公布";
  }

  /* ---------- 没有海报时的占位图 ----------
     和原版海报同为 402×226 比例、同样的深蓝配色，
     不会把别的活动海报错挂上来。 */
  function placeholderImage(ev) {
    var year = ev.start ? ev.start.slice(0, 4) : "TBD";
    var city = ev.city || "中国";
    var date = ev.start ? dateLine(ev) : "";

    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="804" height="452" viewBox="0 0 804 452">' +
        '<defs>' +
          '<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0" stop-color="#0a2b7d"/>' +
            '<stop offset="1" stop-color="#2f86f2"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<rect width="804" height="452" fill="url(#g)"/>' +
        '<circle cx="700" cy="70" r="160" fill="#ffffff" opacity="0.05"/>' +
        '<image href="' + SONIC_ICON + '" x="520" y="180" width="240" height="196" opacity="0.95"/>' +
        '<text x="56" y="190" font-family="Microsoft YaHei, sans-serif" font-size="84" ' +
          'font-weight="bold" fill="#ffffff">' + esc(year) + '</text>' +
        '<text x="58" y="252" font-family="Microsoft YaHei, sans-serif" font-size="36" ' +
          'fill="#d5e6ff">' + esc(city) + '</text>' +
        (date
          ? '<text x="58" y="312" font-family="Microsoft YaHei, sans-serif" font-size="24" ' +
            'fill="#a9c8ff">' + esc(date) + "</text>"
          : "") +
        '<text x="58" y="404" font-family="Microsoft YaHei, sans-serif" font-size="18" ' +
          'letter-spacing="3" fill="#8fb4f5">SONIC CHINA EVENT ARCHIVE</text>' +
      '</svg>';

    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  /* ---------- 回到顶部 ---------- */
  function buildToTop() {
    if (document.getElementById("toTop")) return;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "to-top";
    btn.id = "toTop";
    btn.setAttribute("aria-label", "回到顶部");

    var img = document.createElement("img");
    img.src = IMG_ROOT + "pictures/arrow.webp";
    img.alt = "";
    img.addEventListener("error", function () { btn.style.display = "none"; });
    btn.appendChild(img);

    btn.addEventListener("click", function () {
      try {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (e) {
        window.scrollTo(0, 0);
      }
    });

    /* 接近底部时抬高按钮，始终和页脚保持 GAP 距离 */
    var GAP = 44;
    function keepClearOfFooter() {
      var bottom = GAP;
      var footer = document.querySelector(".endpage");
      if (footer) {
        var rect = footer.getBoundingClientRect();
        if (rect.top < window.innerHeight) {
          // 让按钮底边停在页脚顶部上方 GAP 处
          bottom = Math.max(GAP, window.innerHeight - rect.top + GAP);
        }
      }
      btn.style.bottom = bottom + "px";
    }

    function onScroll() {
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      btn.classList.toggle("is-visible", y > 300);
      keepClearOfFooter();
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", keepClearOfFooter, { passive: true });
    onScroll();

    document.body.appendChild(btn);
    keepClearOfFooter();
  }

  /* ---------- 单张活动卡 ---------- */
  /* 页面在 events/ 子目录里，海报路径按站点根写，用 SITE_ROOT 补前缀 */
  var IMG_ROOT = typeof window.SITE_ROOT === "string" ? window.SITE_ROOT : "";

  function imageUrl(ev) {
    var src = ev.image || "";
    if (!src) return placeholderImage(ev);
    if (/^(?:https?:|data:|\/)/i.test(src)) return src;
    return IMG_ROOT + src;
  }

  function cardHTML(ev) {
    var img = imageUrl(ev);
    var isFan = ev.category === "fan";
    var catName = isFan ? "同人活动" : "官方活动";
    var catClass = isFan ? "cat-fan" : "cat-official";
    var linkDesc = ev.linkDesc || "";
    var links = (ev.links || []).map(function (l, i) {
      /* 有「链接描述」时，用它替换链接显示的文字 */
      var text = (i === 0 && linkDesc) ? linkDesc : l.label;
      return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' +
        esc(text) + "</a>";
    }).join(" / ");

    /* 已结束的活动盖一个倾斜印记（main / history 都会出现，future 自动没有）；
       absolute 定位，不参与布局 */
    var stamp = "";
    if (statusOf(ev) === "past") {
      var stampSrc = IMG_ROOT + "pictures/pic-6cbcf729.webp";
      stamp = '<img class="stamp" src="' + stampSrc +
        '" alt="" onerror="this.style.display=\'none\'">';
    }

    return (
      '<div class="main">' +
        stamp +
        '<div class="content-container">' +
          '<img src="' + img + '" alt="' + esc(ev.title) + '">' +
          '<div class="text-content">' +
            '<p><h3><strong>' + esc(ev.title) + "</strong></h3></p>" +
            '<p><h3>分类：<span class="cat ' + catClass + '">' + catName + "</span></h3></p>" +
            '<p><h4>' + esc(ev.desc) + "</h4></p>" +
            "<p><h3>日期：" + esc(dateLine(ev)) + "</h3></p>" +
            "<p><h3>地点：" + esc(placeLine(ev)) + "</h3></p>" +
            (links ? "<p><h3>相关链接：" + links + "</h3></p>" : "") +
          "</div>" +
        "</div>" +
      "</div>"
    );
  }

  /* ---------- 空状态 ---------- */
  var EMPTY_TEXT = {
    holding: [
      "还没有收录任何活动。",
      "在后台添加活动后，这里会按时间倒序列出全部内容，筹备中的排在最后。"
    ],
    future: [
      "目前没有已确认的未来活动安排。",
      "如后续有任何活动的消息我们会添加在此，若您是活动主办，请通过网页底部的联系邮箱联系我们添加您的活动！"
    ],
    history: [
      "还没有往期活动的记录。",
      "活动结束后会自动归档到这里，按时间倒序排列。"
    ]
  };

  function archiveSummary() {
    // 统计时也跳过被隐藏的活动，否则数字和页面上看到的对不上
    var all = (typeof EVENTS !== "undefined" ? EVENTS : [])
      .filter(function (ev) { return !ev.hidden; });
    var past = 0, tbd = 0, active = 0;
    all.forEach(function (ev) {
      var s = statusOf(ev);
      if (s === "past") past++;
      else if (s === "tbd") tbd++;
      else active++;
    });
    var parts = [];
    if (past) parts.push("往期 " + past + " 场");
    if (active) parts.push("进行中或即将开催 " + active + " 场");
    if (tbd) parts.push("筹备中 " + tbd + " 条");
    return parts.length ? "目前站内收录：" + parts.join(" · ") + "。" : "";
  }

  function emptyHTML() {
    if (isFiltered()) {
      var parts = [];
      if (filters.q) parts.push("关键词「" + filters.q + "」");
      if (filters.category !== "all") parts.push(filters.category === "fan" ? "同人活动" : "官方活动");
      if (filters.year !== "all") parts.push(filters.year + " 年");
      if (filters.month !== "all") parts.push(Number(filters.month) + " 月");
      return (
        '<div class="main is-empty">' +
          '<div class="text-content">' +
            "<p><h3><strong>没有符合筛选条件的活动</strong></h3></p>" +
            "<p><h4>当前筛选：" + esc(parts.join(" · ")) + "。换一个分类或时间试试。</h4></p>" +
          "</div>" +
        "</div>"
      );
    }

    var t = EMPTY_TEXT[PAGE] || EMPTY_TEXT.holding;
    var summary = archiveSummary();
    return (
      '<div class="main is-empty">' +
        '<div class="text-content">' +
          "<p><h3><strong>" + esc(t[0]) + "</strong></h3></p>" +
          "<p><h4>" + esc(t[1]) + "</h4></p>" +
          (summary ? "<p><h3>" + esc(summary) + "</h3></p>" : "") +
        "</div>" +
      "</div>"
    );
  }

  /* ---------- 页头筛选条 ---------- */
  function yearsInData() {
    var set = {};
    (typeof EVENTS !== "undefined" ? EVENTS : []).forEach(function (ev) {
      if (ev.start) set[ev.start.slice(0, 4)] = 1;
    });
    return Object.keys(set).sort().reverse();
  }

  function syncHeadFilter() {
    var chips = document.querySelectorAll(".hf-chip");
    Array.prototype.forEach.call(chips, function (btn) {
      btn.setAttribute("aria-pressed", String(btn.getAttribute("data-cat") === filters.category));
    });
  }

  function buildHeadFilter() {
    var host = document.querySelector(".title");
    if (!host || document.getElementById("headFilter")) return;

    var years = yearsInData();
    if (years.indexOf(filters.year) < 0) filters.year = "all";

    var bar = document.createElement("div");
    bar.className = "head-filter";
    bar.id = "headFilter";

    /* 搜索 */
    var searchWrap = document.createElement("label");
    searchWrap.className = "hf-search";
    var searchInput = document.createElement("input");
    searchInput.type = "search";
    searchInput.placeholder = "搜索活动 / 城市 / 地址…";
    searchInput.setAttribute("aria-label", "搜索活动");
    searchInput.value = filters.q || "";
    var searchTimer = null;
    searchInput.addEventListener("input", function () {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        filters.q = searchInput.value.trim();
        currentPage = 1;
        saveFilters();
        render();
      }, 160);
    });
    searchInput.addEventListener("search", function () {
      filters.q = searchInput.value.trim();
        currentPage = 1;
      saveFilters();
      render();
    });
    searchWrap.appendChild(searchInput);
    bar.appendChild(searchWrap);

    /* 分类：全部 / 官方 / 同人 */
    var group = document.createElement("div");
    group.className = "hf-group";
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", "活动分类");

    [["all", "全部"], ["official", "官方"], ["fan", "同人"]].forEach(function (pair) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hf-chip";
      btn.setAttribute("data-cat", pair[0]);
      btn.textContent = pair[1];
      btn.addEventListener("click", function () {
        filters.category = pair[0];
        currentPage = 1;
        saveFilters();
        syncHeadFilter();
        render();
      });
      group.appendChild(btn);
    });
    bar.appendChild(group);

    /* 年份 */
    var yWrap = document.createElement("label");
    yWrap.className = "hf-label";
    yWrap.appendChild(document.createTextNode("年份"));
    var ySel = document.createElement("select");
    ySel.className = "hf-select";
    ySel.setAttribute("aria-label", "年份");
    ySel.appendChild(new Option("全部", "all"));
    years.forEach(function (y) { ySel.appendChild(new Option(y, y)); });
    ySel.value = filters.year;
    ySel.addEventListener("change", function () {
      filters.year = ySel.value;
        currentPage = 1;
      saveFilters();
      render();
    });
    yWrap.appendChild(ySel);
    bar.appendChild(yWrap);

    /* 月份 */
    var mWrap = document.createElement("label");
    mWrap.className = "hf-label";
    mWrap.appendChild(document.createTextNode("月份"));
    var mSel = document.createElement("select");
    mSel.className = "hf-select";
    mSel.setAttribute("aria-label", "月份");
    mSel.appendChild(new Option("全部", "all"));
    for (var m = 1; m <= 12; m++) {
      var val = (m < 10 ? "0" : "") + m;
      mSel.appendChild(new Option(m + " 月", val));
    }
    mSel.value = filters.month;
    mSel.addEventListener("change", function () {
      filters.month = mSel.value;
        currentPage = 1;
      saveFilters();
      render();
    });
    mWrap.appendChild(mSel);
    bar.appendChild(mWrap);

    /* 重置 */
    var reset = document.createElement("button");
    reset.type = "button";
    reset.className = "hf-reset";
    reset.textContent = "重置";
    reset.addEventListener("click", function () {
      filters = { category: "all", year: "all", month: "all", q: "" };
      saveFilters();
      syncHeadFilter();
      ySel.value = "all";
      mSel.value = "all";
      searchInput.value = "";
      render();
    });
    bar.appendChild(reset);

    host.parentNode.insertBefore(bar, host.nextSibling);
    syncHeadFilter();
  }

  /* ---------- 按页面筛选 ---------- */
  function pick() {
    // 后台勾了「隐藏」的活动，前台一律不显示
    var all = (typeof EVENTS !== "undefined" ? EVENTS : [])
      .filter(function (ev) { return !ev.hidden; })
      .slice()
      .filter(matchesFilters);

    if (PAGE === "future") {
      return all
        .filter(function (ev) { return statusOf(ev) === "tbd"; })
        .sort(function (a, b) { return (a.start || "9999").localeCompare(b.start || "9999"); });
    }

    if (PAGE === "history") {
      return all
        .filter(function (ev) { return statusOf(ev) === "past"; })
        .sort(function (a, b) { return b.start.localeCompare(a.start); });
    }

    // 首页：全部活动，按日期倒序；没有日期的（筹备中）放最后
    return all
      .slice()
      .sort(function (a, b) {
        var sa = a.start || "0000";
        var sb = b.start || "0000";
        return sb.localeCompare(sa);
      });
  }

  /* ---------- 渲染 ---------- */
  /* ---------- 分页 ---------- */
  var PAGE_SIZE = 7;
  var currentPage = 1;

  function render() {
    if (!TARGET) return;

    var list;
    try {
      list = pick();
    } catch (err) {
      list = [];
      if (window.console) console.error(err);
    }

    if (!list.length) {
      TARGET.innerHTML = emptyHTML();
      renderPager(0);
      return;
    }

    var totalPages = Math.ceil(list.length / PAGE_SIZE);
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    var start = (currentPage - 1) * PAGE_SIZE;
    TARGET.innerHTML = list.slice(start, start + PAGE_SIZE).map(cardHTML).join("");
    staggerCards();
    renderPager(totalPages);
  }

  function renderPager(totalPages) {
    var pager = document.getElementById("pager");
    if (!pager) {
      pager = document.createElement("div");
      pager.id = "pager";
      pager.className = "pager";
      if (TARGET && TARGET.parentNode) {
        TARGET.parentNode.insertBefore(pager, TARGET.nextSibling);
      }
    }

    if (totalPages <= 1) {
      pager.hidden = true;
      pager.innerHTML = "";
      return;
    }
    pager.hidden = false;

    var html = "";
    if (currentPage > 1) {
      html += '<button type="button" data-page="' + (currentPage - 1) + '" class="pg-arrow">上一页</button>';
    }
    for (var i = 1; i <= totalPages; i++) {
      html += '<button type="button" data-page="' + i + '"' +
              (i === currentPage ? ' class="is-on"' : '') + ">" + i + "</button>";
    }
    if (currentPage < totalPages) {
      html += '<button type="button" data-page="' + (currentPage + 1) + '" class="pg-arrow">下一页</button>';
    }
    pager.innerHTML = html;
  }

  /* 分页点击：用事件委托，只绑一次 */
  (function () {
    var host = TARGET ? TARGET.parentNode : document.body;
    host.addEventListener("click", function (e) {
      var btn = e.target;
      while (btn && btn !== host) {
        if (btn.tagName === "BUTTON" && btn.hasAttribute("data-page")) {
          currentPage = parseInt(btn.getAttribute("data-page"), 10) || 1;
          render();
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        btn = btn.parentNode;
      }
    });
  })();

  /* 卡片逐个淡入：越靠后的延迟越多，最多累加到 12 张，避免长列表等太久 */
  function staggerCards() {
    var cards = TARGET ? TARGET.querySelectorAll(".main") : [];
    for (var i = 0; i < cards.length; i++) {
      cards[i].style.animationDelay = Math.min(i, 12) * 70 + "ms";
    }
  }

  /* ---------- 页面切换 ----------
     分文件版：三页各自独立，靠 body 的 data-page 决定显示什么。
     单文件版：点「来 / 去」只改地址栏 hash（#future / #history），
     在同一个文件里换背景、换列表，不会出现找不到文件的情况。 */
  var VALID_PAGES = { main: 1, holding: 1, future: 1, history: 1 };
  var PAGE_TITLES = {
    main: "中国索尼克线下活动情报",
    holding: "中国索尼克线下活动情报",
    future: "未来活动｜中国索尼克线下活动情报",
    history: "往期活动｜中国索尼克线下活动情报"
  };

  function applyPage(page) {
    if (!VALID_PAGES[page]) return;
    PAGE = page;
    document.body.className = "page-" + page;
    document.body.setAttribute("data-page", page);
    document.title = PAGE_TITLES[page];
    render();
    window.scrollTo(0, 0);
  }

  function pageFromHash() {
    var key = (location.hash || "").replace(/^#/, "");
    return VALID_PAGES[key] ? key : null;
  }

  function boot() {
    buildHeadFilter();
    buildToTop();
    applyPage(pageFromHash() || PAGE);
    window.addEventListener("hashchange", function () {
      var next = pageFromHash();
      if (next) applyPage(next);
    });

    // 列表渲染完再让页脚淡入，避免布局跳动时被看到
    markReady();
  }

  /* 页脚等页面结构稳定后再显示；
     万一脚本后面出错没走到这里，也用定时器兜底，别让页脚一直不出现 */
  var readyMarked = false;
  function markReady() {
    if (readyMarked) return;
    readyMarked = true;
    // 等一帧，让浏览器先把列表排好版
    requestAnimationFrame(function () {
      document.body.classList.add("is-ready");
    });
  }
  setTimeout(markReady, 1500);

  /* 从加载页进来时页头渐显。
     真正的判断在页面 <head> 里的内联脚本已经做过了（早于渲染，避免闪一下），
     这里只是兜底：万一内联脚本没执行，也能补上。 */
  if (document.documentElement.classList.contains("head-in")) {
    document.body.classList.add("head-in");
  } else if (location.hash === "#fresh") {
    document.body.classList.add("head-in");
    document.documentElement.classList.add("head-in");
    if (window.history && history.replaceState) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
