// Shared by popup.html and feedback.html: t() for scripts, data-i18n* attributes for markup.
(function () {
  var api = globalThis.browser || globalThis.chrome;
  globalThis.t = function (key, subs) { return api.i18n.getMessage(key, subs) || key; };
  document.documentElement.lang = api.i18n.getUILanguage();
  document.querySelectorAll("[data-i18n]").forEach(function (el) { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) { el.placeholder = t(el.dataset.i18nPlaceholder); });
  document.querySelectorAll("[data-i18n-aria]").forEach(function (el) { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
})();
