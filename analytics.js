/* 站点访问统计：只写入匿名访问记录，不读取任何后台数据；不记录 IP 地址或访客身份。 */
(function () {
  "use strict";

  var SUPABASE_URL = "https://poaqoludadwpmolruqpd.supabase.co";
  var SUPABASE_KEY = "sb_publishable_UUjlDiUXKBbeQhkD2nqdWw_Kx8gVXTa";

  if (location.protocol !== "http:" && location.protocol !== "https:") return;
  if (location.pathname.indexOf("/admin") === 0) return;
  if (navigator.doNotTrack === "1" || window.doNotTrack === "1") return;

  function uuid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "v-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
  }

  function getVisitorId() {
    try {
      var id = localStorage.getItem("gdc_visitor_id");
      if (!id || id.length < 8) {
        id = uuid();
        localStorage.setItem("gdc_visitor_id", id);
      }
      return id;
    } catch (e) {
      return uuid();
    }
  }

  function detectDevice() {
    var ua = navigator.userAgent || "";
    if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) {
      return "平板";
    }
    if (/Mobi|iPhone|iPod|Android/i.test(ua)) return "手机";
    return "电脑";
  }

  function detectBrowser() {
    var ua = navigator.userAgent || "";
    if (/MicroMessenger/i.test(ua)) return "微信";
    if (/QQBrowser/i.test(ua)) return "QQ 浏览器";
    if (/Edg\//i.test(ua)) return "Edge";
    if (/OPR\//i.test(ua)) return "Opera";
    if (/Firefox\//i.test(ua)) return "Firefox";
    if (/Chrome\//i.test(ua)) return "Chrome";
    if (/Safari\//i.test(ua)) return "Safari";
    return "其他";
  }

  function getTimezone() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch (e) {
      return "";
    }
  }

  function getReferrer() {
    var ref = document.referrer || "";
    if (!ref) return "";
    try {
      var u = new URL(ref);
      if (u.origin === location.origin) return "";
      return u.href;
    } catch (e) {
      return "";
    }
  }

  function trim(value, max) {
    return String(value == null ? "" : value).trim().slice(0, max);
  }

  function cleanGeo(value, max) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim().slice(0, max);
  }

  function fetchJson(url, timeoutMs) {
    return new Promise(function (resolve) {
      var done = false;
      var finish = function (v) {
        if (!done) { done = true; resolve(v || null); }
      };
      var timer = setTimeout(function () { finish(null); }, timeoutMs);
      try {
        fetch(url, { headers: { "Accept": "application/json" }, mode: "cors" })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (d) { clearTimeout(timer); finish(d); })
          .catch(function () { clearTimeout(timer); finish(null); });
      } catch (e) {
        clearTimeout(timer);
        finish(null);
      }
    });
  }

  /* 通过 IP 获取大致的国家 / 省份 / 城市。只取地区名，不保存 IP。 */
  function getGeo() {
    return new Promise(function (resolve) {
      var done = false;
      var attempts = 0;
      var timer = setTimeout(function () { finish(null); }, 3600);
      function finish(v) {
        if (!done) {
          done = true;
          resolve(v || { country: "", region: "", city: "" });
        }
      }
      function tryFinish(v) {
        if (done) return;
        attempts++;
        if (v && (v.country || v.region || v.city)) {
          clearTimeout(timer);
          finish(v);
        } else if (attempts >= 2) {
          clearTimeout(timer);
          finish(null);
        }
      }
      fetchJson("https://get.geojs.io/v1/ip/geo.json", 3000).then(function (d) {
        tryFinish(d ? {
          country: cleanGeo(d.country, 80),
          region: cleanGeo(d.region, 80),
          city: cleanGeo(d.city, 80)
        } : null);
      });
      fetchJson("https://ipwho.is/", 3000).then(function (d) {
        tryFinish(d && d.success !== false ? {
          country: cleanGeo(d.country, 80),
          region: cleanGeo(d.region, 80),
          city: cleanGeo(d.city, 80)
        } : null);
      });
    });
  }

  function post(payload) {
    try {
      fetch(SUPABASE_URL + "/rest/v1/pageviews", {
        method: "POST",
        headers: {
          "apikey": SUPABASE_KEY,
          "Authorization": "Bearer " + SUPABASE_KEY,
          "Content-Type": "application/json",
          "Prefer": "return=minimal"
        },
        body: JSON.stringify(payload),
        keepalive: true,
        mode: "cors"
      }).catch(function () {});
    } catch (e) {
      /* 统计失败不影响正常访问 */
    }
  }

  function send() {
    var payload = {
      path: trim(location.pathname || "/", 300),
      visitor_id: getVisitorId(),
      title: trim(document.title || "", 300),
      referrer: trim(getReferrer(), 500),
      device: trim(detectDevice(), 30),
      browser: trim(detectBrowser(), 40),
      lang: trim(navigator.language || "", 30),
      timezone: trim(getTimezone(), 60),
      screen: trim(window.screen ? window.screen.width + "x" + window.screen.height : "", 30),
      country: "",
      region: "",
      city: ""
    };

    getGeo().then(function (geo) {
      payload.country = cleanGeo(geo && geo.country, 80);
      payload.region = cleanGeo(geo && geo.region, 80);
      payload.city = cleanGeo(geo && geo.city, 80);
      post(payload);
    });
  }

  if (document.readyState === "complete") {
    send();
  } else {
    window.addEventListener("load", send, { once: true });
  }
})();
