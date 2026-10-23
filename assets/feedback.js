(function () {
  "use strict";

  var SUPPORT_EMAIL = "support@mdtohtml.app";
  var $ = function (id) { return document.getElementById(id); };

  function setStatus(message, error) {
    $("status").textContent = message || "";
    $("status").className = "feedback-status" + (error ? " error" : "");
  }

  function feedbackText() {
    var lines = [
      "Product: " + $("product").value,
      "Feedback type: " + $("category").value,
      "Contact email: " + ($("email").value.trim() || "Not provided"),
      "Related page: " + ($("pageUrl").value.trim() || "Not provided")
    ];
    if ($("includeBrowser").checked) {
      lines.push("Browser: " + navigator.userAgent);
    }
    lines.push("", "Message:", $("message").value.trim());
    return lines.join("\n");
  }

  function subject() {
    return "[mdtohtml Feedback] " + $("product").value + " — " + $("category").value;
  }

  function valid() {
    if (!$("feedbackForm").reportValidity()) return false;
    if ($("message").value.trim().length < 5) {
      setStatus("Please enter at least 5 characters.", true);
      $("message").focus();
      return false;
    }
    return true;
  }

  var params = new URLSearchParams(location.search);
  if (params.get("product") === "extension") $("product").value = "Browser Extension";
  if (params.get("url")) $("pageUrl").value = params.get("url").slice(0, 1200);

  // Opened by the extension's setUninstallURL: ask why the user left.
  if (params.get("reason") === "uninstall") {
    $("product").value = "Browser Extension";
    var option = document.createElement("option");
    option.value = "Uninstall reason" + (params.get("v") ? " (v" + params.get("v").slice(0, 20) + ")" : "");
    option.textContent = "Why I uninstalled";
    $("category").prepend(option);
    $("category").value = option.value;
    document.querySelector(".feedback-hero h1").textContent = "Sorry to see you go.";
    document.querySelector(".feedback-hero p").textContent = "Save Page as HTML has been removed. One sentence on what went wrong or what was missing helps us fix it for everyone.";
    $("message").placeholder = "For example: it didn't work on a site I use, the saved file looked wrong, I needed a different format…";
  }

  $("message").addEventListener("input", function () {
    $("counter").textContent = this.value.length + " / 3000";
    setStatus("");
  });

  $("feedbackForm").addEventListener("submit", function (event) {
    event.preventDefault();
    if (!valid()) return;
    setStatus("Your email app has been opened. Review the message, then send it to " + SUPPORT_EMAIL + ".");
    location.href = "mailto:" + SUPPORT_EMAIL + "?subject=" + encodeURIComponent(subject()) + "&body=" + encodeURIComponent(feedbackText());
  });

  $("copyFeedback").addEventListener("click", async function () {
    if (!valid()) return;
    try {
      await navigator.clipboard.writeText("To: " + SUPPORT_EMAIL + "\nSubject: " + subject() + "\n\n" + feedbackText());
      setStatus("Feedback copied. You can email it to " + SUPPORT_EMAIL + ".");
    } catch (_) {
      setStatus("Copy failed. Please email " + SUPPORT_EMAIL + " directly.", true);
    }
  });
})();
