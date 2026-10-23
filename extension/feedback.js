(function () {
  "use strict";

  var SUPPORT_EMAIL = "support@mdtohtml.app";
  var api = globalThis.browser || globalThis.chrome;
  var VERSION = api.runtime.getManifest().version;
  var $ = function (id) { return document.getElementById(id); };
  var params = new URLSearchParams(location.search);
  var pageTitle = (params.get("title") || "").slice(0, 200);
  var pageUrl = (params.get("url") || "").slice(0, 1200);

  function setStatus(message, error) {
    $("status").textContent = message || "";
    $("status").className = "status" + (error ? " error" : "");
  }

  function feedbackText() {
    var lines = [
      "Feedback type: " + $("category").value,
      "Contact email: " + ($("email").value.trim() || "Not provided"),
      "Extension version: " + VERSION,
      "Browser language: " + api.i18n.getUILanguage()
    ];
    if ($("includePage").checked && (pageTitle || pageUrl)) {
      lines.push("Page title: " + (pageTitle || "Unknown"));
      lines.push("Page URL: " + (pageUrl || "Unknown"));
    }
    lines.push("", "Message:", $("message").value.trim());
    return lines.join("\n");
  }

  function mailtoUrl() {
    var subject = "[mdtohtml Feedback] " + $("category").value;
    return "mailto:" + SUPPORT_EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(feedbackText());
  }

  function valid() {
    if (!$("feedbackForm").reportValidity()) return false;
    if ($("message").value.trim().length < 5) {
      setStatus(t("fbMinErr"), true);
      $("message").focus();
      return false;
    }
    return true;
  }

  if (pageTitle || pageUrl) {
    $("pageContext").hidden = false;
    $("contextTitle").textContent = pageTitle || t("fbCurrentPage");
    $("contextUrl").textContent = pageUrl;
  } else {
    $("includePage").checked = false;
  }

  $("message").addEventListener("input", function () {
    $("counter").textContent = this.value.length + " / 3000";
    setStatus("");
  });

  $("feedbackForm").addEventListener("submit", function (event) {
    event.preventDefault();
    if (!valid()) return;
    setStatus(t("fbOpened", SUPPORT_EMAIL));
    location.href = mailtoUrl();
  });

  $("copyFeedback").addEventListener("click", async function () {
    if (!valid()) return;
    try {
      await navigator.clipboard.writeText("To: " + SUPPORT_EMAIL + "\nSubject: [mdtohtml Feedback] " + $("category").value + "\n\n" + feedbackText());
      setStatus(t("fbCopied", SUPPORT_EMAIL));
    } catch (_) {
      setStatus(t("fbCopyFailed", SUPPORT_EMAIL), true);
    }
  });
})();
