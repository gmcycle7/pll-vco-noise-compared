/* nav.js — injects the sidebar, language toggle, pager, in-page TOC and
   back-to-top button on every page. Language ('en' | 'zh') comes from
   <body data-lang="zh">; English pages omit it. Page id from data-page. */
(function () {
  var PAGES = [
    { id: "00", base: "index",                   en: "Home / Overview",            zh: "首頁 / 總覽" },
    { id: "01", base: "01-jitter-definitions",    en: "Jitter Definitions",         zh: "Jitter 定義" },
    { id: "02", base: "02-c2c-to-phase-noise",    en: "VCO C2C Jitter → Phase Noise", zh: "C2C Jitter → 相位雜訊" },
    { id: "03", base: "03-conventional-pll",      en: "Conventional PLL",           zh: "傳統 PLL" },
    { id: "04", base: "04-sspll",                 en: "SSPLL — Gao 2009 JSSC",       zh: "SSPLL — Gao 2009" },
    { id: "05", base: "05-afpll",                 en: "AFPLL / Feedforward PLL",     zh: "AFPLL / 前饋 PLL" },
    { id: "06", base: "06-fpec",                  en: "Fast Phase-Error Correction PLL", zh: "快速相位誤差校正 PLL" },
    { id: "07", base: "07-mdll",                  en: "MDLL Deep Dive",              zh: "MDLL 深入解析" },
    { id: "08", base: "08-injection-locked",      en: "Injection-Locked PLL — Lee 2009", zh: "注入鎖定 PLL — Lee 2009" },
    { id: "09", base: "09-fir-fractional-n",      en: "FIR Fractional-N PLL — Kong 2018", zh: "FIR 分數-N PLL — Kong 2018" },
    { id: "10", base: "10-fixed-bandwidth",       en: "Fixed-BW Comparison (7 arch)", zh: "固定頻寬比較（七架構）" },
    { id: "11", base: "11-optimum-bandwidth",     en: "Optimum-BW with Input Noise", zh: "最佳頻寬 + 輸入雜訊" },
    { id: "12", base: "12-simulator",             en: "Interactive Simulator",       zh: "互動模擬器" },
    { id: "13", base: "13-appendix",              en: "Code & Formula Appendix",     zh: "公式與程式碼附錄" },
    { id: "14", base: "14-references",            en: "References & Further Reading", zh: "參考文獻與延伸閱讀" },
    { id: "15", base: "15-deriv-conventional",    en: "Conventional PLL",            zh: "傳統 PLL", group: "Derivations", groupZh: "逐步推導" },
    { id: "16", base: "16-deriv-sspll",           en: "SSPLL",                      zh: "SSPLL" },
    { id: "17", base: "17-deriv-afpll",           en: "AFPLL",                      zh: "AFPLL" },
    { id: "18", base: "18-deriv-fpec",            en: "Fast Phase-Error Correction", zh: "快速相位誤差校正" },
    { id: "19", base: "19-deriv-mdll",            en: "MDLL",                       zh: "MDLL" },
    { id: "20", base: "20-deriv-injection",       en: "Injection-Locked PLL",       zh: "注入鎖定 PLL" },
    { id: "21", base: "21-deriv-firfn",           en: "FIR Fractional-N PLL",       zh: "FIR 分數-N PLL" }
  ];
  var STR = {
    en: { brand: "Seven PLL Architectures", tag: "VCO-noise suppression, compared end-to-end",
          menu: "☰ Menu", onpage: "On this page", top: "↑ Top" },
    zh: { brand: "七種 PLL 架構", tag: "VCO 雜訊抑制，完整比較",
          menu: "☰ 選單", onpage: "本頁章節", top: "↑ 回頂" }
  };
  var lang = document.body.getAttribute("data-lang") === "zh" ? "zh" : "en";
  var cur = document.body.getAttribute("data-page") || "00";
  var t = STR[lang];
  function fileFor(p) { return p.base + (lang === "zh" ? ".zh" : "") + ".html"; }
  function titleFor(p) { return lang === "zh" ? p.zh : p.en; }
  var curPage = PAGES.filter(function (p) { return p.id === cur; })[0] || PAGES[0];

  // ---- theme (applied before charts draw; reload-based toggle like the language switch) ----
  var theme = "dark";
  try { if (localStorage.getItem("pll-theme") === "light") theme = "light"; } catch (e) {}
  if (theme === "light") document.documentElement.setAttribute("data-theme", "light");
  function toggleTheme() {
    try { localStorage.setItem("pll-theme", theme === "light" ? "dark" : "light"); } catch (e) {}
    location.reload();
  }

  // ---- sidebar ----
  var side = document.createElement("aside");
  side.id = "sidebar";
  var links = PAGES.map(function (p) {
    var pg = p.id === "00" ? "·" : p.id;
    var head = p.group ? '<div class="navgroup">' + (lang === "zh" ? p.groupZh : p.group) + "</div>" : "";
    return head + '<a href="' + fileFor(p) + '"' + (p.id === cur ? ' class="active"' : "") +
      '><span class="pg">' + pg + '</span>' + titleFor(p) + "</a>";
  }).join("");
  side.innerHTML =
    '<div class="brand"><b>' + t.brand + '</b><span>' + t.tag + '</span>' +
    '<div class="langtoggle">' +
      '<a href="' + curPage.base + '.html"' + (lang === "en" ? ' class="active"' : "") + '>EN</a>' +
      '<a href="' + curPage.base + '.zh.html"' + (lang === "zh" ? ' class="active"' : "") + '>中文</a>' +
      '<button id="themeBtn" class="themebtn" aria-label="toggle theme">' + (theme === "light" ? "☾" : "☀") + '</button>' +
    '</div></div>' +
    '<button id="navtoggle" aria-label="menu">' + t.menu + '</button>' +
    "<nav>" + links + "</nav>";

  // ---- wrap content into layout, leaving <script> nodes in <body> ----
  var layout = document.createElement("div"); layout.className = "layout";
  var contentDiv = document.createElement("div"); contentDiv.className = "content";
  var mainEl = document.createElement("main");
  Array.prototype.slice.call(document.body.childNodes).forEach(function (n) {
    if (n.nodeType === 1 && n.nodeName === "SCRIPT") return;
    mainEl.appendChild(n);
  });

  // ---- pager ----
  var idx = PAGES.map(function (p) { return p.id; }).indexOf(cur);
  var prev = PAGES[idx - 1], next = PAGES[idx + 1];
  if (prev || next) {
    var prevLbl = lang === "zh" ? "← 上一頁" : "← Previous", nextLbl = lang === "zh" ? "下一頁 →" : "Next →";
    var pager = document.createElement("div"); pager.className = "pager";
    pager.innerHTML =
      (prev ? '<a href="' + fileFor(prev) + '"><small>' + prevLbl + "</small>" + titleFor(prev) + "</a>" : "<span></span>") +
      (next ? '<a class="next" href="' + fileFor(next) + '"><small>' + nextLbl + "</small>" + titleFor(next) + "</a>" : "<span></span>");
    mainEl.appendChild(pager);
  }

  contentDiv.appendChild(mainEl);
  layout.appendChild(side);
  layout.appendChild(contentDiv);
  document.body.appendChild(layout);

  // ---- mobile menu toggle ----
  var tgl = document.getElementById("navtoggle");
  if (tgl) tgl.addEventListener("click", function () { side.classList.toggle("open"); });
  var themeBtn = document.getElementById("themeBtn");
  if (themeBtn) themeBtn.addEventListener("click", toggleTheme);

  // ---- in-page TOC (only when there are several sections) ----
  var heads = Array.prototype.slice.call(mainEl.querySelectorAll("h2")).filter(function (h) {
    return h.textContent.trim().length > 0;
  });
  if (heads.length >= 4) {
    heads.forEach(function (h, i) { if (!h.id) h.id = "sec-" + i; });
    var toc = document.createElement("nav"); toc.className = "pagetoc";
    toc.innerHTML = '<span class="toc-t">' + t.onpage + '</span>' +
      heads.map(function (h) { return '<a href="#' + h.id + '">' + h.textContent.trim() + "</a>"; }).join("");
    var firstH2 = heads[0];
    firstH2.parentNode.insertBefore(toc, firstH2);
    // scroll-spy
    var tocLinks = Array.prototype.slice.call(toc.querySelectorAll("a"));
    var spy = function () {
      var y = window.scrollY + 120, act = 0;
      for (var i = 0; i < heads.length; i++) if (heads[i].offsetTop <= y) act = i;
      tocLinks.forEach(function (a, i) { a.classList.toggle("active", i === act); });
    };
    window.addEventListener("scroll", spy, { passive: true }); spy();
  }

  // ---- back-to-top ----
  var bt = document.createElement("button"); bt.className = "backtop"; bt.textContent = t.top;
  bt.setAttribute("aria-label", "back to top");
  bt.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  document.body.appendChild(bt);
  var showBt = function () { bt.classList.toggle("show", window.scrollY > 600); };
  window.addEventListener("scroll", showBt, { passive: true }); showBt();
})();
