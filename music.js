/* 果栋橙的星球 · 背景音乐播放器：随机歌单，每次打开随机选一首，播完自动随机切下一首，不提供手动切歌按钮 */
(function () {
  "use strict";

  var SUPABASE_URL = "https://poaqoludadwpmolruqpd.supabase.co";
  var SUPABASE_KEY = "sb_publishable_UUjlDiUXKBbeQhkD2nqdWw_Kx8gVXTa";
  var TRACKS_URL = SUPABASE_URL + "/rest/v1/music_tracks?select=id,title,url,file_name,created_at&enabled=eq.true&order=created_at.asc&limit=200";
  var LAST_TRACK_KEY = "gdc_music_last_track_v1";
  var state = {
    tracks: [],
    index: -1,
    track: null,
    loaded: false,
    needsTap: false,
    gestureBound: false,
    loadingTrack: false,
    failCount: 0,
    playToken: 0
  };

  function $(id) { return document.getElementById(id); }
  function safeUrl(value) {
    var url = String(value == null ? "" : value).trim();
    return /^https?:\/\//i.test(url) ? url : "";
  }
  function cleanTitle(row) {
    var raw = row && row.title != null && String(row.title).trim() !== ""
      ? row.title
      : String((row && row.file_name) || "").replace(/\.[^.]+$/, "");
    return String(raw || "").replace(/\s+/g, " ").trim().slice(0, 40) || "背景音乐";
  }
  function readLastTrackId() {
    try { return sessionStorage.getItem(LAST_TRACK_KEY) || ""; } catch (e) { return ""; }
  }
  function rememberTrackId(id) {
    try { sessionStorage.setItem(LAST_TRACK_KEY, String(id || "")); } catch (e) { /* noop */ }
  }

  function setPlayerClass(name, on) {
    var player = $("musicPlayer");
    if (player) player.classList.toggle(name, !!on);
  }

  function setStateText(text) {
    var el = $("musicState");
    if (el) el.textContent = text;
  }

  function playingText() {
    return state.tracks.length > 1 ? "随机播放中" : "正在播放";
  }

  function setPlayingUI(playing) {
    setPlayerClass("is-playing", playing);
    var btn = $("musicToggle");
    if (btn) btn.setAttribute("aria-label", playing ? "暂停背景音乐" : "播放背景音乐");
    var audio = $("bgMusicAudio");
    if (playing) {
      setStateText(playingText());
    } else if (state.needsTap) {
      setStateText("点一下开始播放");
    } else if (audio && state.track) {
      setStateText(audio.error ? "音乐加载失败" : "已暂停 · 点播放");
    }
  }

  function setNeedsTap(on, message) {
    state.needsTap = !!on;
    setPlayerClass("needs-tap", !!on);
    if (on) {
      setStateText(message || "点一下开始播放");
      bindGesture();
    }
  }

  function onGesture(e) {
    if (!state.needsTap || !state.track) return;
    if (e && e.target && e.target.closest && e.target.closest("#musicPlayer")) return;
    attemptPlay();
  }

  function bindGesture() {
    if (state.gestureBound) return;
    state.gestureBound = true;
    document.addEventListener("pointerdown", onGesture, true);
    document.addEventListener("keydown", onGesture, true);
    document.addEventListener("touchstart", onGesture, { capture: true, passive: true });
  }

  function unbindGesture() {
    if (!state.gestureBound) return;
    state.gestureBound = false;
    document.removeEventListener("pointerdown", onGesture, true);
    document.removeEventListener("keydown", onGesture, true);
    document.removeEventListener("touchstart", onGesture, true);
  }

  function attemptPlay() {
    var audio = $("bgMusicAudio");
    if (!state.track || !audio) return Promise.resolve(false);
    var token = ++state.playToken;
    var result;
    try {
      result = audio.play();
    } catch (err) {
      state.loadingTrack = false;
      setNeedsTap(true, "点一下开始播放");
      setPlayingUI(false);
      return Promise.resolve(false);
    }
    if (result && typeof result.then === "function") {
      return result.then(function () {
        if (token !== state.playToken) return false;
        state.needsTap = false;
        state.loadingTrack = false;
        state.failCount = 0;
        setPlayerClass("needs-tap", false);
        unbindGesture();
        setPlayingUI(true);
        return true;
      }).catch(function (err) {
        if (token !== state.playToken) return false;
        state.loadingTrack = false;
        var blocked = err && err.name === "NotAllowedError";
        setNeedsTap(blocked, blocked ? "点一下开始播放" : "点播放键听听看");
        setPlayingUI(false);
        return false;
      });
    }
    var playing = !audio.paused;
    state.loadingTrack = false;
    if (playing) {
      state.needsTap = false;
      setPlayerClass("needs-tap", false);
      unbindGesture();
    }
    setPlayingUI(playing);
    return Promise.resolve(playing);
  }

  function randomIndex(len, exclude) {
    if (len <= 1) return 0;
    var i = Math.floor(Math.random() * len);
    if (exclude != null && exclude >= 0 && exclude < len && i === exclude) {
      i = (i + 1 + Math.floor(Math.random() * (len - 1))) % len;
    }
    return i;
  }

  function pickStartIndex(tracks) {
    if (!tracks.length) return -1;
    var lastId = readLastTrackId();
    var lastIdx = -1;
    if (lastId && tracks.length > 1) {
      for (var i = 0; i < tracks.length; i++) {
        if (String(tracks[i].id) === lastId) { lastIdx = i; break; }
      }
    }
    return randomIndex(tracks.length, lastIdx);
  }

  function resetProgress() {
    var fill = $("musicProgressFill");
    if (fill) fill.style.width = "0%";
  }

  function setupMediaSession() {
    try {
      if (!("mediaSession" in navigator)) return;
      if (window.MediaMetadata) {
        navigator.mediaSession.metadata = new window.MediaMetadata({
          title: state.track ? state.track.title : "背景音乐",
          artist: "果栋橙",
          album: "果栋橙的星球 · 随机歌单"
        });
      }
      navigator.mediaSession.setActionHandler("play", function () { attemptPlay(); });
      navigator.mediaSession.setActionHandler("pause", function () {
        var audio = $("bgMusicAudio");
        if (audio) audio.pause();
      });
    } catch (e) { /* noop */ }
  }

  function syncMediaState(playing) {
    try {
      if ("mediaSession" in navigator) {
        navigator.mediaSession.playbackState = playing ? "playing" : "paused";
      }
    } catch (e) { /* noop */ }
  }

  function bindEvents() {
    var audio = $("bgMusicAudio");
    var toggle = $("musicToggle");
    if (!audio || !toggle) return;

    toggle.addEventListener("click", function (e) {
      e.preventDefault();
      if (!state.track) return;
      if (audio.paused) {
        state.needsTap = false;
        setPlayerClass("needs-tap", false);
        unbindGesture();
        attemptPlay();
      } else {
        audio.pause();
      }
    });

    audio.addEventListener("play", function () {
      state.needsTap = false;
      setPlayerClass("needs-tap", false);
      unbindGesture();
      setPlayingUI(true);
    });
    audio.addEventListener("playing", function () {
      state.loadingTrack = false;
      state.failCount = 0;
      setPlayerClass("is-playing", true);
      setStateText(playingText());
      syncMediaState(true);
    });
    audio.addEventListener("waiting", function () {
      if (state.track && !state.loadingTrack) setStateText("正在缓冲…");
    });
    audio.addEventListener("pause", function () {
      if (!state.track || state.loadingTrack) return;
      if (!audio.ended) syncMediaState(false);
      setPlayingUI(false);
    });
    audio.addEventListener("ended", function () {
      if (!state.track || !state.tracks.length) return;
      if (state.tracks.length === 1) {
        try { audio.currentTime = 0; } catch (e) { /* noop */ }
        audio.src = state.track.url;
        try { audio.load(); } catch (e2) { /* noop */ }
        attemptPlay();
        return;
      }
      loadTrackAt(randomIndex(state.tracks.length, state.index), true);
    });
    audio.addEventListener("timeupdate", function () {
      var fill = $("musicProgressFill");
      if (!fill) return;
      var d = audio.duration;
      var pct = (isFinite(d) && d > 0) ? Math.max(0, Math.min(100, (audio.currentTime / d) * 100)) : 0;
      fill.style.width = pct.toFixed(2) + "%";
    });
    audio.addEventListener("error", function () {
      if (!state.track) return;
      state.loadingTrack = false;
      state.failCount += 1;
      if (state.tracks.length > 1 && state.failCount < state.tracks.length) {
        loadTrackAt(randomIndex(state.tracks.length, state.index), true);
        return;
      }
      state.needsTap = false;
      setPlayerClass("needs-tap", false);
      unbindGesture();
      setPlayingUI(false);
      setStateText("音乐加载失败");
    });
  }

  function loadTrackAt(index, autoPlay) {
    var audio = $("bgMusicAudio");
    if (!audio || !state.tracks.length) return;
    if (index < 0 || index >= state.tracks.length) index = randomIndex(state.tracks.length, -1);
    var row = state.tracks[index];
    var url = safeUrl(row && row.url);
    if (!row || !url) return;
    var title = row.title || cleanTitle(row);
    state.index = index;
    state.track = { id: row.id, title: title, url: url };
    rememberTrackId(row.id);
    var titleEl = $("musicTitle");
    if (titleEl) titleEl.textContent = title;
    var player = $("musicPlayer");
    if (player) {
      player.title = state.tracks.length > 1 ? ("随机歌单 · 共 " + state.tracks.length + " 首") : "背景音乐";
    }
    state.loadingTrack = true;
    state.playToken += 1;
    state.needsTap = false;
    setPlayerClass("needs-tap", false);
    setPlayerClass("is-playing", false);
    unbindGesture();
    resetProgress();
    setStateText("正在准备播放…");
    try { audio.pause(); } catch (e) { /* noop */ }
    audio.src = url;
    try { audio.load(); } catch (e2) { /* noop */ }
    setupMediaSession();
    if (autoPlay !== false) attemptPlay();
  }

  function loadTracks() {
    var player = $("musicPlayer");
    var audio = $("bgMusicAudio");
    var header = $("siteHeader");
    if (!player || !audio) return;
    fetch(TRACKS_URL, {
      headers: { "apikey": SUPABASE_KEY, "Authorization": "Bearer " + SUPABASE_KEY, "Accept": "application/json" },
      cache: "no-store"
    }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).then(function (rows) {
      state.loaded = true;
      var tracks = [];
      if (Array.isArray(rows)) {
        rows.forEach(function (row) {
          var url = row ? safeUrl(row.url) : "";
          if (!row || !url) return;
          tracks.push({
            id: row.id,
            title: cleanTitle(row),
            url: url
          });
        });
      }
      state.tracks = tracks;
      if (!tracks.length) {
        player.hidden = true;
        if (header) header.classList.remove("has-music");
        return;
      }
      player.hidden = false;
      if (header) header.classList.add("has-music");
      try { audio.volume = 0.6; } catch (e) {}
      loadTrackAt(pickStartIndex(tracks), true);
    }).catch(function () {
      state.loaded = true;
      player.hidden = true;
      if (header) header.classList.remove("has-music");
    });
  }

  function init() {
    if (!$("musicPlayer") || !$("bgMusicAudio")) return;
    bindEvents();
    loadTracks();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  try {
    if (new URLSearchParams(location.search).has("debug")) {
      window.__musicDebug = {
        state: state,
        play: function () { return attemptPlay(); },
        pause: function () { var a = $("bgMusicAudio"); if (a) a.pause(); },
        audio: function () { return $("bgMusicAudio"); },
        nextRandom: function () {
          if (state.tracks.length <= 1) return -1;
          var next = randomIndex(state.tracks.length, state.index);
          loadTrackAt(next, true);
          return next;
        },
        forceEnded: function () {
          var a = $("bgMusicAudio");
          if (a) a.dispatchEvent(new Event("ended"));
        }
      };
    }
  } catch (e) { /* noop */ }
})();
