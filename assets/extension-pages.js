(function () {
  "use strict";
  var choice = document.getElementById("guideLanguage");
  var view = document.getElementById("sampleView");
  var leaving = document.documentElement.classList.contains("leaving");
  if (!view && !leaving) return;
  var english = new WeakMap();
  var language = (navigator.language || "en").toLowerCase();
  choice.value = /^zh(?:-|$)/.test(language) ? (/hant|tw|hk|mo/.test(language) ? "tw" : "cn") : "en";
  var requested = new URLSearchParams(location.search);
  if (["en", "cn", "tw"].includes(requested.get("lang"))) choice.value = requested.get("lang");
  if (view && requested.get("utm_medium") === "welcome" && requested.get("utm_source") === "chrome_extension") {
    document.getElementById("guideId").hidden = true;
    document.getElementById("installedId").hidden = false;
  }
  choice.parentElement.hidden = false;
  function translate() {
    var lang = choice.value;
    document.documentElement.lang = {en:"en",cn:"zh-CN",tw:"zh-TW"}[lang];
    document.querySelectorAll("[data-cn]").forEach(function (el) {
      var field = el.tagName === "IMG" ? "alt" : el.tagName === "TEXTAREA" ? "placeholder" : "textContent";
      if (!english.has(el)) english.set(el, el[field]);
      el[field] = el.dataset[lang] || english.get(el);
    });
    document.querySelectorAll('a[href^="/welcome/"],a[href^="/feedback/?product=extension"]').forEach(function (el) {
      var dest = new URL(el.href);
      dest.searchParams.set("lang", lang);
      el.href = dest.pathname + dest.search + dest.hash;
    });
    if (leaving) document.getElementById("exitFallback").setAttribute("aria-label",
      {en:"Copy feedback manually",cn:"手动复制反馈",tw:"手動複製意見"}[lang]);
    var title = document.querySelector("#sampleView h1, #uninstall h1, #quickstart h1");
    if (view && view.querySelector("h1")) document.title = view.querySelector("h1").textContent;
    else if (leaving) document.title = title.textContent + " | Save Page as HTML";
    else document.title = {en:"Welcome to Save Page as HTML",cn:"欢迎使用 Save Page as HTML",tw:"歡迎使用 Save Page as HTML"}[lang];
  }
  choice.addEventListener("change", translate);
  if (!view) return translate();
  document.querySelector(".sample-launch").hidden = false;
  function route() {
    var sample = location.hash === "#sample";
    document.getElementById("quickstart").hidden = sample;
    view.hidden = !sample;
    view.replaceChildren();
    if (sample) view.appendChild(document.getElementById("sampleTemplate").content.cloneNode(true));
    translate();
    var details = location.hash === "#images" || location.hash === "#permissions" ?
      document.getElementById(location.hash.slice(1)) : null;
    if (details) {
      details.open = true;
      details.scrollIntoView({block:"center"});
    } else if (sample || location.hash === "#quickstart") {
      if (sample) view.querySelector("h1").focus({preventScroll:true});
      else document.querySelector(".sample-launch").focus({preventScroll:true});
      window.scrollTo({top:0, behavior:"instant"});
    }
  }
  window.addEventListener("hashchange", route);
  route();
})();
