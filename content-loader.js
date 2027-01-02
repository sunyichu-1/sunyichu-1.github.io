/* 前台文字加载器：从 Supabase 读取管理员发布过的文字；没有修改过的字段保持网页默认内容。 */
(function () {
  "use strict";

  var SUPABASE_URL = "https://poaqoludadwpmolruqpd.supabase.co";
  var SUPABASE_KEY = "sb_publishable_UUjlDiUXKBbeQhkD2nqdWw_Kx8gVXTa";

  if (location.pathname.indexOf("/admin") === 0) return;

  function applyContent(content) {
    if (!content || typeof content !== "object") return;

    Array.prototype.forEach.call(document.querySelectorAll("[data-edit]"), function (el) {
      var key = el.getAttribute("data-edit");
      if (Object.prototype.hasOwnProperty.call(content, key) && typeof content[key] === "string") {
        el.textContent = content[key];
      }
    });

    Array.prototype.forEach.call(document.querySelectorAll("[data-edit-list]"), function (el) {
      var key = el.getAttribute("data-edit-list");
      if (!Object.prototype.hasOwnProperty.call(content, key)) return;
      var raw = content[key];
      var items = [];
      if (Array.isArray(raw)) {
        items = raw.map(function (s) { return String(s).trim(); });
      } else if (typeof raw === "string") {
        items = raw.split(/\r?\n/).map(function (s) { return s.trim(); });
      } else {
        return;
      }
      items = items.filter(Boolean);
      var isList = el.tagName === "UL" || el.tagName === "OL";
      el.innerHTML = "";
      if (!items.length) return;
      items.forEach(function (text) {
        var node = document.createElement(isList ? "li" : "span");
        if (!isList) node.className = "tag";
        node.textContent = text;
        el.appendChild(node);
      });
    });

    if (typeof content.page_title === "string" && content.page_title.trim()) {
      document.title = content.page_title.trim();
    }
  }

  fetch(SUPABASE_URL + "/rest/v1/site_content?id=eq.main&select=content", {
    headers: {
      "apikey": SUPABASE_KEY,
      "Authorization": "Bearer " + SUPABASE_KEY,
      "Accept": "application/json"
    },
    cache: "no-store"
  })
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (rows) {
      if (Array.isArray(rows) && rows[0] && rows[0].content) {
        applyContent(rows[0].content);
      }
    })
    .catch(function () {});
})();
