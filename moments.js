/* 果栋橙的星球 · 朋友圈：前台只读展示，按时间从新到旧翻页 */
(function () {
  "use strict";

  var SUPABASE_URL = "https://poaqoludadwpmolruqpd.supabase.co";
  var SUPABASE_KEY = "sb_publishable_UUjlDiUXKBbeQhkD2nqdWw_Kx8gVXTa";
  var TABLE_URL = SUPABASE_URL + "/rest/v1/moments";
  var PAGE_SIZE = 5;
  var state = {
    open: false,
    loading: false,
    hasMore: true,
    error: false,
    posts: [],
    galleries: {},
    lastFocus: null,
    prevBodyOverflow: "",
    lightbox: null,
    summaryLoaded: false
  };

  function $(id) { return document.getElementById(id); }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function safeUrl(value) {
    var url = String(value == null ? "" : value).trim();
    return /^https?:\/\//i.test(url) ? url : "";
  }

  function parseImages(value) {
    var arr = value;
    if (typeof arr === "string") {
      try { arr = JSON.parse(arr); } catch (e) { arr = []; }
    }
    if (!Array.isArray(arr)) return [];
    return arr.map(safeUrl).filter(Boolean).slice(0, 9);
  }

  function normalizePost(row) {
    if (!row) return null;
    var id = String(row.id || "");
    var content = String(row.content == null ? "" : row.content).replace(/\r\n/g, "\n").trim();
    var images = parseImages(row.images);
    var video = safeUrl(row.video_url);
    if (!id || (!content && !images.length && !video)) return null;
    return { id: id, content: content, images: images, video: video, created_at: String(row.created_at || "") };
  }

  function formatTime(iso, short) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    try {
      var now = new Date();
      var parts = new Intl.DateTimeFormat("zh-CN", {
        timeZone: "Asia/Shanghai", year: "numeric", month: "numeric", day: "numeric",
        hour: "2-digit", minute: "2-digit", hour12: false
      }).formatToParts(d);
      var map = {};
      for (var i = 0; i < parts.length; i++) map[parts[i].type] = parts[i].value;
      var year = map.year || String(d.getFullYear());
      var month = map.month || String(d.getMonth() + 1);
      var day = map.day || String(d.getDate());
      var hour = map.hour || "00";
      var minute = map.minute || "00";
      if (hour === "24") hour = "00";
      var nowParts = new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", year: "numeric" }).formatToParts(now);
      var nowYear = "";
      for (var j = 0; j < nowParts.length; j++) if (nowParts[j].type === "year") nowYear = nowParts[j].value;
      var datePart = (short || year === nowYear) ? (month + "月" + day + "日") : (year + "年" + month + "月" + day + "日");
      return datePart + " " + hour + ":" + minute;
    } catch (e) {
      return iso.slice(0, 16).replace("T", " ");
    }
  }

  function apiHeaders() {
    return {
      "apikey": SUPABASE_KEY,
      "Authorization": "Bearer " + SUPABASE_KEY,
      "Accept": "application/json"
    };
  }

  function updateEntrySummary() {
    var sub = $("momentsEntrySub");
    if (!sub) return;
    fetch(TABLE_URL + "?select=created_at&hidden=eq.false&order=created_at.desc&limit=1", {
      headers: apiHeaders(), cache: "no-store"
    }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).then(function (rows) {
      if (Array.isArray(rows) && rows[0] && rows[0].created_at) {
        sub.textContent = "最近更新于 " + formatTime(rows[0].created_at, true) + " · 点进来看看照片、视频和文字";
      } else {
        sub.textContent = "还没有发布动态，先来看看其他内容吧";
      }
    }).catch(function () {
      sub.textContent = "看看果栋橙最近分享的照片、视频和文字";
    });
  }

  function renderMore() {
    var btn = $("momentsLoadMore");
    var end = $("momentsEnd");
    if (!btn || !end) return;
    if (state.loading) {
      btn.hidden = false; btn.disabled = true; btn.textContent = "翻页中…"; end.hidden = true;
      return;
    }
    if (state.error && state.posts.length) {
      btn.hidden = false; btn.disabled = false; btn.textContent = "加载失败，点击重试"; end.hidden = true;
      return;
    }
    if (state.hasMore && state.posts.length) {
      btn.hidden = false; btn.disabled = false; btn.textContent = "加载更早的朋友圈"; end.hidden = true;
      return;
    }
    btn.hidden = true;
    btn.disabled = false;
    if (!state.hasMore && state.posts.length) {
      end.hidden = false;
    } else {
      end.hidden = true;
    }
  }

  function renderFeed(mode) {
    var feed = $("momentsFeed");
    if (!feed) return;
    if (mode === "loading") {
      feed.innerHTML = '<div class="moments-loading">正在翻看朋友圈…</div>';
      renderMore();
      return;
    }
    if (mode === "error") {
      feed.innerHTML = '<div class="moments-error">朋友圈暂时打不开，可能是网络开小差了。<br>稍后再试一次吧。</div>';
      renderMore();
      return;
    }
    if (!state.posts.length) {
      feed.innerHTML = '<div class="moments-empty">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="6.5" width="17" height="13" rx="3.2"/><circle cx="9" cy="11.4" r="2.1"/><path d="m5.6 17 4.3-4 3 2.6 2.5-2.1 3 3.5"/></svg>' +
        '<strong>还没有发布朋友圈</strong>果栋橙还没有分享第一条动态，过段时间再来看看吧。' +
        '</div>';
      renderMore();
      return;
    }
    state.galleries = {};
    feed.innerHTML = state.posts.map(function (post, idx) {
      state.galleries[post.id] = post.images;
      var textHtml = post.content ? '<p class="moment-text">' + escapeHtml(post.content) + '</p>' : "";
      var mediaHtml = "";
      if (post.images.length || post.video) {
        var inner = "";
        if (post.images.length) {
          var count = Math.min(post.images.length, 9);
          inner += '<div class="moment-images count-' + count + '">' + post.images.map(function (url, i) {
            return '<button type="button" class="moment-img-btn" data-gallery="' + escapeHtml(post.id) + '" data-index="' + i + '" aria-label="查看第 ' + (i + 1) + ' 张图片">' +
              '<img src="' + escapeHtml(url) + '" alt="朋友圈图片 ' + (i + 1) + '" loading="lazy" decoding="async"></button>';
          }).join("") + '</div>';
        }
        if (post.video) {
          inner += '<div class="moment-video-wrap"><video controls playsinline preload="metadata" src="' + escapeHtml(post.video) + '"></video></div>';
        }
        mediaHtml = '<div class="moment-media">' + (post.images.length && post.video ? '<div class="moment-media-stack">' + inner + '</div>' : inner) + '</div>';
      }
      var timeText = formatTime(post.created_at, false);
      return '<article class="moment-card" style="animation-delay:' + Math.min(idx, 5) * 0.04 + 's">' +
        '<div class="moment-avatar"><img src="assets/orange-avatar.svg" alt="果栋橙的头像"></div>' +
        '<div class="moment-body">' +
          '<h3 class="moment-author">果栋橙</h3>' +
          textHtml + mediaHtml +
          '<div class="moment-foot"><time datetime="' + escapeHtml(post.created_at) + '">' + escapeHtml(timeText) + '</time><i></i><span>果栋橙的星球</span></div>' +
        '</div>' +
      '</article>';
    }).join("");
    renderMore();
  }

  function loadMoments(reset) {
    if (!reset && (state.loading || !state.hasMore)) return Promise.resolve();
    if (reset) {
      state.posts = [];
      state.hasMore = true;
      state.error = false;
      state.loading = false;
      renderFeed("loading");
    }
    state.loading = true;
    state.error = false;
    renderMore();
    var offset = state.posts.length;
    var url = TABLE_URL + "?select=id,content,images,video_url,created_at&hidden=eq.false&order=created_at.desc&limit=" + (PAGE_SIZE + 1) + "&offset=" + offset;
    return fetch(url, { headers: apiHeaders(), cache: "no-store" }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).then(function (rows) {
      if (!Array.isArray(rows)) throw new Error("bad data");
      var hasMore = rows.length > PAGE_SIZE;
      var page = rows.slice(0, PAGE_SIZE).map(normalizePost).filter(Boolean);
      state.hasMore = hasMore;
      state.posts = state.posts.concat(page);
      state.error = false;
      state.loading = false;
      renderFeed("list");
      maybeAutoFill();
    }).catch(function () {
      state.loading = false;
      state.error = true;
      if (!state.posts.length) renderFeed("error");
      else renderMore();
    });
  }

  function maybeAutoFill() {
    var overlay = $("momentsOverlay");
    if (!overlay || overlay.hidden || state.loading || !state.hasMore || state.error) return;
    if (overlay.scrollHeight <= overlay.clientHeight + 80) loadMoments(false);
  }

  /* ===== Lightbox ===== */
  function openLightbox(galleryId, index) {
    var urls = state.galleries[galleryId] || [];
    if (!urls.length) return;
    var i = Math.max(0, Math.min(urls.length - 1, Number(index) || 0));
    state.lightbox = { urls: urls, index: i };
    var box = $("momentLightbox");
    box.hidden = false;
    updateLightbox();
  }

  function updateLightbox() {
    if (!state.lightbox) return;
    var urls = state.lightbox.urls;
    var i = state.lightbox.index;
    $("momentLightboxImg").src = urls[i];
    $("momentLightboxImg").alt = "朋友圈大图 " + (i + 1);
    $("momentLightboxCount").textContent = (i + 1) + " / " + urls.length;
    $("momentLightboxPrev").hidden = urls.length <= 1;
    $("momentLightboxNext").hidden = urls.length <= 1;
  }

  function closeLightbox() {
    if (!state.lightbox) return;
    state.lightbox = null;
    var box = $("momentLightbox");
    box.hidden = true;
    $("momentLightboxImg").removeAttribute("src");
  }

  function stepLightbox(dir) {
    if (!state.lightbox) return;
    var len = state.lightbox.urls.length;
    if (len <= 1) return;
    state.lightbox.index = (state.lightbox.index + dir + len) % len;
    updateLightbox();
  }

  /* ===== Open / close ===== */
  function openMoments() {
    var overlay = $("momentsOverlay");
    if (!overlay || !overlay.hidden) return;
    state.lastFocus = document.activeElement;
    state.prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    state.open = true;
    overlay.hidden = false;
    overlay.scrollTop = 0;
    loadMoments(true);
    window.setTimeout(function () {
      var closeBtn = $("momentsClose");
      if (closeBtn && typeof closeBtn.focus === "function") closeBtn.focus({ preventScroll: true });
    }, 70);
  }

  function closeMoments() {
    var overlay = $("momentsOverlay");
    if (!overlay || overlay.hidden) return;
    closeLightbox();
    overlay.hidden = true;
    state.open = false;
    document.body.style.overflow = state.prevBodyOverflow || "";
    if (state.lastFocus && typeof state.lastFocus.focus === "function") {
      try { state.lastFocus.focus({ preventScroll: true }); } catch (e) { /* noop */ }
    }
    updateEntrySummary();
  }

  function bind() {
    var entry = $("openMomentsBtn");
    var overlay = $("momentsOverlay");
    var closeBtn = $("momentsClose");
    var feed = $("momentsFeed");
    var loadMore = $("momentsLoadMore");
    var lightbox = $("momentLightbox");

    if (entry) entry.addEventListener("click", function (e) { e.preventDefault(); openMoments(); });
    if (closeBtn) closeBtn.addEventListener("click", closeMoments);
    if (loadMore) loadMore.addEventListener("click", function () {
      if (state.loading) return;
      if (state.error) {
        state.error = false;
        if (!state.posts.length) loadMoments(true);
        else loadMoments(false);
      } else {
        loadMoments(false);
      }
    });

    if (feed) feed.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest(".moment-img-btn") : null;
      if (!btn) return;
      openLightbox(btn.getAttribute("data-gallery"), btn.getAttribute("data-index"));
    });

    if (overlay) {
      overlay.addEventListener("scroll", function () {
        if (state.loading || !state.hasMore || state.error || overlay.hidden) return;
        if (overlay.scrollTop + overlay.clientHeight >= overlay.scrollHeight - 260) loadMoments(false);
      }, { passive: true });
    }

    if (typeof window.IntersectionObserver === "function") {
      var sentinel = $("momentsSentinel");
      if (sentinel && overlay) {
        var io = new IntersectionObserver(function (entries) {
          for (var i = 0; i < entries.length; i++) {
            if (entries[i].isIntersecting && !overlay.hidden && !state.loading && state.hasMore && !state.error) {
              loadMoments(false);
            }
          }
        }, { root: overlay, rootMargin: "260px 0px" });
        io.observe(sentinel);
      }
    }

    if (lightbox) {
      lightbox.addEventListener("click", function (e) {
        if (e.target === lightbox) closeLightbox();
      });
      $("momentLightboxClose").addEventListener("click", closeLightbox);
      $("momentLightboxPrev").addEventListener("click", function () { stepLightbox(-1); });
      $("momentLightboxNext").addEventListener("click", function () { stepLightbox(1); });
    }

    // 捕获阶段先处理 Esc，避免穿透到星球详情层把「关于我」也一起关掉
    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (state.lightbox) {
          e.preventDefault();
          e.stopImmediatePropagation();
          closeLightbox();
          return;
        }
        if (overlay && !overlay.hidden) {
          e.preventDefault();
          e.stopImmediatePropagation();
          closeMoments();
        }
      } else if (state.lightbox && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        stepLightbox(e.key === "ArrowLeft" ? -1 : 1);
      }
    }, true);

    updateEntrySummary();
    renderMore();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
  else bind();

  try {
    if (new URLSearchParams(location.search).has("debug")) {
      window.__momentsDebug = {
        open: openMoments,
        close: closeMoments,
        state: state,
        loadMore: function () { return loadMoments(false); }
      };
    }
  } catch (e) { /* noop */ }
})();
