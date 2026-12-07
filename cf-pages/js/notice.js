/* ---------- 开屏公告 ----------
   每次打开网站都显示；勾了「不再显示」后，只有在后台改过公告内容时才会再出现。 */

(function () {
  var SEEN_KEY = "sonic-notice-seen";

  function buildMask() {
    var mask = document.createElement("div");
    mask.className = "notice-mask";
    mask.id = "noticeMask";
    mask.hidden = true;
    mask.innerHTML =
      '<div class="notice-card" role="dialog" aria-modal="true" aria-labelledby="noticeTitle">' +
        '<h2 class="notice-title" id="noticeTitle"></h2>' +
        '<div class="notice-body"></div>' +
        '<div class="notice-foot">' +
          '<label class="notice-skip">' +
            '<input type="checkbox" id="noticeSkip">' +
            "<span>不再显示</span>" +
          "</label>" +
          '<button type="button" class="notice-ok" id="noticeOk">知道了</button>' +
        "</div>" +
      "</div>";
    document.body.appendChild(mask);
    return mask;
  }

  function showNotice(data) {
    var mask = document.getElementById("noticeMask") || buildMask();
    var titleEl = mask.querySelector(".notice-title");
    var bodyEl = mask.querySelector(".notice-body");

    titleEl.textContent = data.title || "公告";
    bodyEl.textContent = data.body || "";

    mask.hidden = false;
    // 读一次布局，强制浏览器先把「隐藏」那一帧算出来，再加类触发过渡
    void mask.offsetHeight;
    mask.classList.add("is-show");

    function close() {
      if (mask.querySelector("#noticeSkip").checked) {
        try { localStorage.setItem(SEEN_KEY, data.updated || "1"); } catch (e) {}
      }
      mask.classList.remove("is-show");
      setTimeout(function () { mask.hidden = true; }, 260);
    }

    mask.querySelector("#noticeOk").addEventListener("click", close);
    mask.addEventListener("click", function (e) {
      if (e.target === mask) close();
    });
    document.addEventListener("keydown", function esc(e) {
      if (e.key === "Escape") {
        document.removeEventListener("keydown", esc);
        close();
      }
    });
  }

  function initNotice() {
    fetch("/data/notice.json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data) return;
        if (!data.title && !data.body) return;   // 空公告不弹

        var seen = "";
        try { seen = localStorage.getItem(SEEN_KEY) || ""; } catch (e) {}

        // 已经点过「不再显示」，而且公告内容没变过，就不再打扰
        if (seen && data.updated && seen === data.updated) return;

        showNotice(data);
      })
      .catch(function () {});
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initNotice);
  } else {
    initNotice();
  }
})();
