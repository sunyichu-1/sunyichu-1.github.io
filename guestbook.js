/* 果栋橙的星球 · 留言板：公开读取、匿名写入、左侧滚动留言墙 */
(function () {
  "use strict";

  var SUPABASE_URL = "https://poaqoludadwpmolruqpd.supabase.co";
  var SUPABASE_KEY = "sb_publishable_UUjlDiUXKBbeQhkD2nqdWw_Kx8gVXTa";
  var TABLE_URL = SUPABASE_URL + "/rest/v1/guestbook";
  var NAME_KEY = "gdc_guest_name_v1";
  var LAST_POST_KEY = "gdc_guest_last_post_v1";
  var LIKED_KEY = "gdc_guest_liked_v1";
  var VISITOR_KEY = "gdc_guest_visitor_v1";
  var THROTTLE_MS = 6000;
  var BLOCKED_WORDS = ["代开发票", "加微信", "刷单", "返利", "兼职", "博彩", "赌博", "色情", "裸聊", "约炮", "毒品", "枪支", "外挂", "贷款", "办证", "出售账号", "加qq", "vx", "telegram"];
  var PALETTES = [
    ["#ffd08a", "#ff8a2a"], ["#ffc2d4", "#f27aa0"], ["#b9f3d8", "#55b899"],
    ["#bfd4ff", "#6f8cff"], ["#ffe29a", "#f5b13b"], ["#d6c2ff", "#9b7bff"]
  ];

  var state = {
    messages: [],
    loading: false,
    loaded: false,
    submitting: false,
    loadError: false,
    lastFocus: null,
    legacy: false
  };

  function $(id) { return document.getElementById(id); }
  function clean(value, max) {
    var s = String(value == null ? "" : value).replace(/\r\n/g, "\n").trim();
    if (!max) return s;
    return Array.from(s).slice(0, max).join("");
  }
  function collapseSpaces(value, max) {
    return clean(String(value == null ? "" : value).replace(/\s+/g, " "), max);
  }
  function countChars(value) { return Array.from(String(value || "")).length; }
  function safeGet(key) {
    try { return window.localStorage.getItem(key) || ""; } catch (e) { return ""; }
  }
  function safeSet(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* noop */ }
  }
  function paletteFor(name) {
    var h = 0;
    var s = String(name || "?");
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return PALETTES[h % PALETTES.length];
  }
  function initialOf(name) {
    var chars = Array.from(String(name || "?").trim());
    return chars.length ? chars[0] : "?";
  }
  function applyPalette(el, name) {
    var p = paletteFor(name);
    el.style.setProperty("--gb-a", p[0]);
    el.style.setProperty("--gb-b", p[1]);
  }
  function formatTime(iso) {
    if (!iso) return "新留言";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    try {
      return new Intl.DateTimeFormat("zh-CN", {
        month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
        hour12: false, timeZone: "Asia/Shanghai"
      }).format(d).replace(/\//g, "-");
    } catch (e) {
      return (d.getMonth() + 1) + "-" + d.getDate();
    }
  }
  function normalize(row) {
    return {
      id: String(row && row.id || ""),
      name: collapseSpaces(row && row.name, 24) || "匿名访客",
      message: clean(row && row.message, 300),
      reply: clean(row && row.reply, 300) || "",
      pinned: !!(row && row.pinned),
      likes: Math.max(0, parseInt(row && row.likes, 10) || 0),
      created_at: row && row.created_at || ""
    };
  }
  function readLiked() {
    try {
      var arr = JSON.parse(safeGet(LIKED_KEY) || "[]");
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function isLiked(id) { return readLiked().indexOf(String(id)) >= 0; }
  function markLiked(id) {
    var arr = readLiked();
    if (arr.indexOf(String(id)) < 0) arr.push(String(id));
    safeSet(LIKED_KEY, JSON.stringify(arr.slice(-120)));
  }
  function getVisitorId() {
    try {
      var id = localStorage.getItem(VISITOR_KEY);
      if (!id || id.length < 8) {
        id = (window.crypto && typeof window.crypto.randomUUID === "function")
          ? window.crypto.randomUUID()
          : "v-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
        localStorage.setItem(VISITOR_KEY, id);
      }
      return id;
    } catch (e) {
      return "v-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
    }
  }
  function findBlocked(text) {
    var lower = String(text || "").toLowerCase();
    for (var i = 0; i < BLOCKED_WORDS.length; i++) {
      if (lower.indexOf(BLOCKED_WORDS[i]) >= 0) return true;
    }
    if (/https?:\/\/|www\./i.test(lower)) return true;
    if ((lower.match(/\d/g) || []).length >= 9) return true;
    return false;
  }
  function apiHeaders(extra) {
    var h = {
      "apikey": SUPABASE_KEY,
      "Authorization": "Bearer " + SUPABASE_KEY,
      "Accept": "application/json"
    };
    if (extra) {
      for (var k in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, k)) h[k] = extra[k];
      }
    }
    return h;
  }

  function makeTickerItem(m) {
    var item = document.createElement("article");
    item.className = "gb-ticker-item";
    var avatar = document.createElement("span");
    avatar.className = "gb-avatar";
    avatar.textContent = initialOf(m.name);
    applyPalette(avatar, m.name);
    var copy = document.createElement("div");
    copy.className = "gb-ticker-copy";
    var meta = document.createElement("div");
    meta.className = "gb-meta";
    var strong = document.createElement("strong");
    strong.textContent = m.name;
    var time = document.createElement("time");
    time.textContent = formatTime(m.created_at);
    if (m.pinned) { var pin = document.createElement("span"); pin.className = "gb-pin"; pin.textContent = "置顶"; meta.appendChild(pin); }
    meta.appendChild(strong);
    meta.appendChild(time);
    var p = document.createElement("p");
    p.textContent = m.message;
    copy.appendChild(meta);
    copy.appendChild(p);
    item.appendChild(avatar);
    item.appendChild(copy);
    return item;
  }

  function makeCard(m) {
    var card = document.createElement("article");
    card.className = "gb-card" + (m.pinned ? " is-pinned" : "");
    var top = document.createElement("div");
    top.className = "gb-card-top";
    var avatar = document.createElement("span");
    avatar.className = "gb-avatar";
    avatar.textContent = initialOf(m.name);
    applyPalette(avatar, m.name);
    var who = document.createElement("div");
    who.className = "gb-card-who";
    var whoMain = document.createElement("div");
    whoMain.className = "gb-who-main";
    var strong = document.createElement("strong");
    strong.textContent = m.name;
    whoMain.appendChild(strong);
    if (m.pinned) { var pin = document.createElement("span"); pin.className = "gb-pin"; pin.textContent = "置顶"; whoMain.appendChild(pin); }
    var time = document.createElement("time");
    time.textContent = formatTime(m.created_at);
    who.appendChild(whoMain);
    who.appendChild(time);
    top.appendChild(avatar);
    top.appendChild(who);
    var p = document.createElement("p");
    p.textContent = m.message;
    card.appendChild(top);
    card.appendChild(p);
    if (m.reply) {
      var reply = document.createElement("div");
      reply.className = "gb-reply";
      var label = document.createElement("span");
      label.className = "gb-reply-label";
      label.textContent = "果栋橙 回复";
      var rp = document.createElement("p");
      rp.textContent = m.reply;
      reply.appendChild(label);
      reply.appendChild(rp);
      card.appendChild(reply);
    }
    var foot = document.createElement("div");
    foot.className = "gb-card-foot";
    var liked = isLiked(m.id);
    var likeBtn = document.createElement("button");
    likeBtn.type = "button";
    likeBtn.className = "gb-like" + (liked ? " is-liked" : "");
    likeBtn.setAttribute("data-like-id", m.id);
    likeBtn.setAttribute("aria-pressed", liked ? "true" : "false");
    likeBtn.setAttribute("aria-label", liked ? "已点赞" : "给这条留言点赞");
    likeBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>';
    var likeText = document.createElement("span");
    likeText.textContent = liked ? "已赞" : "点赞";
    var likeCount = document.createElement("b");
    likeCount.textContent = String(m.likes || 0);
    likeBtn.appendChild(likeText);
    likeBtn.appendChild(likeCount);
    foot.appendChild(likeBtn);
    card.appendChild(foot);
    return card;
  }

  function updateCounts() {
    var total = state.messages.length;
    var badge = $("guestbookBadge");
    if (badge) badge.textContent = total > 99 ? "99+" : String(total);
    var tickerCount = $("guestbookTickerCount");
    if (tickerCount) tickerCount.textContent = state.loadError && !total ? "暂时离线" : "LIVE · " + total + " 条";
    var totalEl = $("gbTotal");
    if (totalEl) totalEl.textContent = total + " 条";
    var mobileCount = $("mobileWallCount");
    if (mobileCount) mobileCount.textContent = total > 99 ? "99+" : String(total);
  }

  function renderTicker() {
    var track = $("guestbookTrack");
    var win = document.querySelector(".gb-ticker-window");
    if (!track) return;
    track.className = "guestbook-track";
    track.style.removeProperty("--gb-dur");
    track.innerHTML = "";

    var group = document.createElement("div");
    group.className = "gb-loop-group";
    var list = state.messages.length
      ? state.messages.slice(0, 20)
      : [{
          name: "果栋橙",
          message: state.loadError
            ? "留言墙暂时连不上，稍后再来看看吧～"
            : "欢迎来到果栋橙的星球，留下你的名字和一句话吧～",
          created_at: ""
        }];
    list.forEach(function (m) { group.appendChild(makeTickerItem(m)); });
    track.appendChild(group);

    updateCounts();

    window.requestAnimationFrame(function () {
      if (!win) return;
      var contentH = group.offsetHeight;
      var windowH = win.clientHeight;
      if (contentH > windowH - 10) {
        var clone = group.cloneNode(true);
        clone.setAttribute("aria-hidden", "true");
        track.appendChild(clone);
        var dur = Math.max(14, Math.round(contentH / 12));
        track.style.setProperty("--gb-dur", dur + "s");
        track.classList.add("is-loop");
      } else {
        track.classList.add("is-float");
      }
    });
  }

  function renderList() {
    var listEl = $("gbList");
    if (!listEl) return;
    listEl.innerHTML = "";
    if (state.loading && !state.loaded) {
      var loading = document.createElement("div");
      loading.className = "gb-loading";
      loading.textContent = "正在加载留言…";
      listEl.appendChild(loading);
      return;
    }
    if (!state.messages.length) {
      var empty = document.createElement("div");
      empty.className = "gb-empty";
      empty.textContent = state.loadError
        ? "留言墙暂时没有连上，请稍后再试；也可以先写一条留言～"
        : "还没有留言，来当第一个在这颗星球上留言的人吧～";
      listEl.appendChild(empty);
      return;
    }
    state.messages.forEach(function (m) { listEl.appendChild(makeCard(m)); });
  }

  function renderAll() {
    renderTicker();
    renderList();
  }

  function fetchMessages(select, order) {
    return fetch(TABLE_URL + "?select=" + select + "&hidden=eq.false&order=" + order + "&limit=100", {
      headers: apiHeaders(),
      cache: "no-store"
    }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    });
  }
  function loadMessages(silent) {
    if (state.loading) return Promise.resolve();
    state.loading = true;
    if (!silent) renderList();
    var fullQuery = state.legacy
      ? fetchMessages("id,name,message,created_at", "created_at.desc")
      : fetchMessages("id,name,message,created_at,reply,pinned,likes", "pinned.desc,created_at.desc");
    return fullQuery.catch(function (err) {
      if (state.legacy) throw err;
      state.legacy = true;
      return fetchMessages("id,name,message,created_at", "created_at.desc");
    }).then(function (rows) {
      if (Array.isArray(rows)) {
        state.messages = rows.map(normalize).filter(function (m) { return m.message; });
        state.loadError = false;
      }
      state.loaded = true;
      state.loading = false;
      renderAll();
    }).catch(function () {
      state.loadError = true;
      state.loaded = true;
      state.loading = false;
      renderAll();
    });
  }

  function setStatus(text, type) {
    var el = $("gbStatus");
    if (!el) return;
    el.textContent = text || "";
    el.className = "gb-status" + (type ? " " + type : "");
  }

  function updateFieldCounts() {
    var name = $("gbName"), msg = $("gbMessage");
    var nameCount = $("gbNameCount"), msgCount = $("gbMessageCount");
    if (name && nameCount) nameCount.textContent = countChars(name.value) + "/24";
    if (msg && msgCount) msgCount.textContent = countChars(msg.value) + "/300";
  }

  function openBoard() {
    var overlay = $("guestbookOverlay");
    if (!overlay || !overlay.hidden) return;
    state.lastFocus = document.activeElement;
    overlay.hidden = false;
    loadMessages(true);
    window.setTimeout(function () {
      var target = window.innerWidth > 760 ? $("gbName") : $("guestbookClose");
      if (target && typeof target.focus === "function") target.focus();
    }, 80);
  }

  function closeBoard() {
    var overlay = $("guestbookOverlay");
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    if (state.lastFocus && typeof state.lastFocus.focus === "function") {
      try { state.lastFocus.focus(); } catch (e) { /* noop */ }
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (state.submitting) return;
    var nameInput = $("gbName"), msgInput = $("gbMessage"), btn = $("gbSubmit");
    if (!nameInput || !msgInput || !btn) return;
    var name = collapseSpaces(nameInput.value, 24);
    var message = clean(msgInput.value, 300);
    if (!name) {
      setStatus("先写一下你的名字吧～", "error");
      nameInput.focus();
      return;
    }
    if (countChars(name) > 24) {
      setStatus("名字最多 24 个字哦～", "error");
      nameInput.focus();
      return;
    }
    if (!message) {
      setStatus("留言内容还没有写呢～", "error");
      msgInput.focus();
      return;
    }
    if (countChars(message) > 300) {
      setStatus("留言最多 300 个字哦～", "error");
      msgInput.focus();
      return;
    }
    if (findBlocked(name) || findBlocked(message)) {
      setStatus("留言里好像包含了链接、手机号或不适合公开展示的词，请修改后再发送。", "error");
      msgInput.focus();
      return;
    }
    var lastPost = Number(safeGet(LAST_POST_KEY) || 0);
    if (lastPost && Date.now() - lastPost < THROTTLE_MS) {
      setStatus("留言太快啦，稍等几秒再发一条～", "error");
      return;
    }

    state.submitting = true;
    btn.disabled = true;
    setStatus("正在把留言送上星球…", "");
    fetch(TABLE_URL, {
      method: "POST",
      headers: apiHeaders({
        "Content-Type": "application/json",
        "Prefer": "return=representation"
      }),
      body: JSON.stringify({ name: name, message: message })
    }).then(function (res) {
      if (!res.ok) return res.text().then(function (t) { throw new Error(t || ("HTTP " + res.status)); });
      return res.json();
    }).then(function (rows) {
      var saved = Array.isArray(rows) && rows[0] ? normalize(rows[0]) : {
        id: "local-" + Date.now(), name: name, message: message, created_at: new Date().toISOString()
      };
      state.messages = [saved].concat(state.messages.filter(function (m) { return m.id !== saved.id; }));
      state.loaded = true;
      state.loadError = false;
      renderAll();
      safeSet(LAST_POST_KEY, String(Date.now()));
      safeSet(NAME_KEY, name);
      msgInput.value = "";
      updateFieldCounts();
      setStatus("留言已送达，已经出现在左侧留言墙啦 ✨", "ok");
      state.submitting = false;
      btn.disabled = false;
      loadMessages(true);
    }).catch(function () {
      state.submitting = false;
      btn.disabled = false;
      setStatus("发送失败了，请检查网络后再试一次～", "error");
    });
  }

  function handleLike(id, btn) {
    if (!id || id.indexOf("local-") === 0 || btn.disabled) return;
    if (isLiked(id)) {
      setStatus("你已经给这条留言点过赞啦～", "ok");
      return;
    }
    btn.disabled = true;
    fetch(SUPABASE_URL + "/rest/v1/rpc/like_guestbook_message", {
      method: "POST",
      headers: apiHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ p_id: id, p_visitor: getVisitorId() })
    }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).then(function (data) {
      if (!data || !data.ok) throw new Error("bad response");
      markLiked(id);
      state.messages.forEach(function (m) { if (m.id === id) m.likes = Number(data.likes) || m.likes + 1; });
      renderAll();
      setStatus("已点赞，谢谢你的喜欢～", "ok");
    }).catch(function () {
      btn.disabled = false;
      setStatus("点赞失败，稍后再试试～", "error");
    });
  }

  function bind() {
    var openBtn = $("openGuestbook");
    var ticker = $("guestbookTicker");
    var overlay = $("guestbookOverlay");
    var closeBtn = $("guestbookClose");
    var form = $("guestbookForm");
    var nameInput = $("gbName");
    var msgInput = $("gbMessage");
    var listEl = $("gbList");

    if (openBtn) openBtn.addEventListener("click", openBoard);
    var contactGuest = $("contactGuestbookBtn");
    if (contactGuest) contactGuest.addEventListener("click", openBoard);
    if (listEl) listEl.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest("[data-like-id]") : null;
      if (btn) handleLike(btn.getAttribute("data-like-id"), btn);
    });
    if (ticker) {
      ticker.addEventListener("click", openBoard);
      ticker.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openBoard();
        }
      });
    }
    if (closeBtn) closeBtn.addEventListener("click", closeBoard);
    if (overlay) {
      overlay.addEventListener("click", function (e) {
        if (e.target === overlay) closeBoard();
      });
    }
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && overlay && !overlay.hidden) {
        e.preventDefault();
        closeBoard();
      }
    });
    if (form) form.addEventListener("submit", handleSubmit);
    if (nameInput) {
      nameInput.value = safeGet(NAME_KEY);
      nameInput.addEventListener("input", function () {
        if (countChars(nameInput.value) > 24) nameInput.value = Array.from(nameInput.value).slice(0, 24).join("");
        updateFieldCounts();
      });
    }
    if (msgInput) {
      msgInput.addEventListener("input", function () {
        if (countChars(msgInput.value) > 300) msgInput.value = Array.from(msgInput.value).slice(0, 300).join("");
        updateFieldCounts();
      });
    }
    updateFieldCounts();
    renderTicker();
    renderList();
    loadMessages(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bind);
  } else {
    bind();
  }
})();
