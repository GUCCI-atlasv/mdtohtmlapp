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
  if (params.get("reason") === "uninstall") {
    showExit();
    return;
  }
  if (params.get("product") === "extension") $("product").value = "Browser Extension";
  if (params.get("url")) {
    try {
      var ref = new URL(params.get("url"));
      if (/^https?:$/.test(ref.protocol)) $("pageUrl").value = (ref.origin + ref.pathname).slice(0, 1200);
    } catch (_) {}
  }

  $("message").addEventListener("input", function () {
    $("counter").textContent = this.value.length + " / 3000";
    setStatus("");
  });

  $("feedbackForm").addEventListener("submit", function (event) {
    event.preventDefault();
    if (!valid()) return;
    setStatus("If your email app opens, review and send the message to " + SUPPORT_EMAIL + ".");
    compose(subject(), feedbackText());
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

  function compose(title, body) {
    location.href = "mailto:" + SUPPORT_EMAIL + "?subject=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(body);
  }

  function showExit() {
    var form = $("exitForm");
    var note = $("exitNote");
    var version = params.get("v") || "";
    if (!/^\d{1,5}(?:\.\d{1,5}){1,3}$/.test(version)) version = "";
    $("support").hidden = true;
    $("uninstall").hidden = false;
    if (version) {
      $("removedVersion").hidden = false;
      $("removedVersion").textContent = "v" + version;
    }

    var reasons = {
      images:"Missing images", layout:"Formatting", content:"Incomplete article",
      failed:"Could not save", pdf:"Editing or PDF export", permissions:"Privacy or permissions",
      once:"One-time use", other:"Other"
    };
    function local(en, cn, tw) {
      return ({cn:cn, tw:tw})[$("guideLanguage").value] || en;
    }
    function change() {
      $("exitStatus").textContent = "";
      $("exitFallback").hidden = true;
      $("exitFallback").value = "";
      $("exitHelp").hidden = form.elements.why.value !== "images";
    }
    form.addEventListener("input", change);
    $("guideLanguage").addEventListener("change", change);
    function content() {
      var selected = reasons[form.elements.why.value];
      var text = note.value.trim();
      if (!selected && !text) {
        $("exitStatus").textContent = local("Choose a reason or add a note.","请选择原因或填写补充说明。","請選擇原因或填寫補充說明。");
        form.querySelector("input").focus();
        return;
      }
      var title = "[Save Page as HTML] Uninstall feedback" + (version ? " v" + version : "");
      var lines = ["Product: Save Page as HTML"];
      if (version) lines.push("Extension version: " + version);
      if (selected) lines.push("Reason: " + selected);
      if ($("exitBrowser").checked) lines.push("Browser: " + navigator.userAgent);
      if (text) lines.push("",text);
      return {title:title, body:lines.join("\n")};
    }
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var draft = content();
      if (!draft) return;
      $("exitStatus").textContent = local("Review and send in your email app. If it didn’t open, use Copy feedback.","请在邮件应用中确认并发送。若未打开，请使用「复制反馈」。","請在郵件應用程式中確認並寄出。若未開啟，請使用「複製意見」。");
      compose(draft.title, draft.body);
    });
    $("copyExit").addEventListener("click", async function () {
      var draft = content();
      if (!draft) return;
      var message = "To: " + SUPPORT_EMAIL + "\nSubject: " + draft.title + "\n\n" + draft.body;
      try {
        await navigator.clipboard.writeText(message);
        $("exitStatus").textContent = local("Copied. Paste it into your email app to send.","已复制，请粘贴到邮件中发送。","已複製，請貼到郵件中寄出。");
      } catch (_) {
        $("exitStatus").textContent = local("Select and copy the text below.","请选中并复制下方文字。","請選取並複製下方文字。");
        var manual = $("exitFallback");
        manual.value = message;
        manual.hidden = false;
        manual.focus();
        manual.select();
      }
    });
  }
})();
