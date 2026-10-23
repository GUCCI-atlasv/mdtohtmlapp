(function () {
  "use strict";

  var api = globalThis.browser || globalThis.chrome;
  var currentTab = null;
  var preparing = 0;
  var filenameTouched = false;
  var contentReady = false;
  var $ = function (id) { return document.getElementById(id); };

  function setStatus(message, kind) {
    $("status").textContent = message || "";
    $("status").className = "status" + (kind ? " " + kind : "");
  }

  function forbidden(url) {
    return !/^https?:|^file:/i.test(url || "");
  }

  function toggleButtons(disabled) {
    $("saveMarkdown").disabled = disabled;
    $("copyMarkdown").disabled = disabled;
    $("saveHtml").disabled = disabled;
  }

  function safeHost(url) {
    try { return new URL(url).hostname || t("localFile"); } catch (_) { return ""; }
  }

  function safeFilename(value) {
    return String(value || "page").replace(/\.(md|html?)$/i, "").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-").replace(/\s+/g, " ").trim().slice(0, 80) || "page";
  }

  async function sendToPage(message) {
    if (!currentTab || forbidden(currentTab.url)) throw new Error(t("errProtected"));
    try {
      await api.scripting.executeScript({ target: { tabId: currentTab.id }, files: ["vendor/readability.js", "content.js"] });
      return await api.tabs.sendMessage(currentTab.id, message);
    } catch (error) {
      throw new Error(/^file:/i.test(currentTab.url || "")
        ? t("errFileAccess")
        : t("errCannotRead"));
    }
  }

  function options() {
    return {
      scope: $("scope").value,
      metadata: $("metadata").checked,
      frontmatter: true,
      cleanContent: $("cleanContent").checked
    };
  }

  function updateStats(result) {
    var parts = [];
    if (result && result.characters) parts.push(t("statChars", result.characters.toLocaleString()));
    if (result && result.imageTotal) parts.push(t("statImages", [String(result.imageValid), String(result.imageTotal)]));
    if (result && result.codeBlocks) parts.push(t("statCode", String(result.codeBlocks)));
    $("stats").textContent = parts.length ? parts.join(" · ") : t("contentReady");
  }

  async function persist() {
    await api.storage.local.set({
      scope: $("scope").value,
      metadata: $("metadata").checked,
      cleanContent: $("cleanContent").checked
    });
  }

  async function prepare() {
    var token = ++preparing;
    contentReady = false;
    toggleButtons(true);
    $("summaryTitle").textContent = t("preparing");
    $("stats").textContent = t("pleaseWait");
    setStatus("");
    try {
      var result = await sendToPage(Object.assign({ type: "MDHTML_PREPARE" }, options()));
      if (token !== preparing) return;
      if (!result || !result.ok) throw new Error((result && result.error) || t("errNoContent"));
      if (!filenameTouched) $("filename").value = result.filename || "page";
      var qualityParts = [result.quality || ""];
      if (result.imageTotal) qualityParts.push(t("statImages", [String(result.imageValid), String(result.imageTotal)]));
      if (result.codeBlocks) qualityParts.push(t("statCode", String(result.codeBlocks)));
      $("quality").textContent = qualityParts.filter(Boolean).join(" · ");
      $("quality").classList.toggle("warn", result.qualityLevel === "warn");
      if (result.imageInvalid) setStatus(t("imagesRemoved", String(result.imageInvalid)), "warn");
      $("summaryTitle").textContent = t("htmlReady");
      updateStats(result);
      contentReady = true;
      await persist();
    } catch (error) {
      if (token !== preparing) return;
      $("quality").textContent = "";
      $("summaryTitle").textContent = t("cannotGenerate");
      $("stats").textContent = t("tryOtherScope");
      setStatus(error.message || t("extractFailed"), "error");
    } finally {
      if (token === preparing) {
        toggleButtons(!contentReady);
      }
    }
  }

  async function download(content, filename, mime) {
    var blob = new Blob([content], { type: mime + ";charset=utf-8" });
    var objectUrl = URL.createObjectURL(blob);
    try {
      await api.downloads.download({ url: objectUrl, filename: filename, saveAs: false });
    } finally {
      setTimeout(function () { URL.revokeObjectURL(objectUrl); }, 15000);
    }
  }

  async function saveMarkdown() {
    if (!contentReady) return;
    toggleButtons(true);
    try {
      var result = await sendToPage(Object.assign({
        type: "MDHTML_EXPORT",
        format: "markdown",
        filename: safeFilename($("filename").value)
      }, options()));
      if (!result || !result.ok) throw new Error((result && result.error) || t("mdFailed"));
      await download(result.content, result.filename, result.mime);
      setStatus(t("saved", result.filename));
    } catch (error) {
      setStatus(error.message || t("downloadFailed"), "error");
    } finally { toggleButtons(false); }
  }

  async function copyMarkdown() {
    if (!contentReady) return;
    try {
      var result = await sendToPage(Object.assign({
        type: "MDHTML_EXPORT",
        format: "markdown",
        filename: safeFilename($("filename").value)
      }, options()));
      if (!result || !result.ok) throw new Error((result && result.error) || t("mdFailed"));
      await navigator.clipboard.writeText(result.content);
      setStatus(t("mdCopied"));
    } catch (_) {
      setStatus(t("copyFailed"), "error");
    }
  }

  async function saveHtml() {
    toggleButtons(true);
    setStatus(t("generatingHtml"), "info");
    try {
      var result = await sendToPage(Object.assign({
        type: "MDHTML_EXPORT",
        format: "html",
        filename: safeFilename($("filename").value)
      }, options()));
      if (!result || !result.ok) throw new Error((result && result.error) || t("htmlFailed"));
      await download(result.content, result.filename, result.mime);
      setStatus(t("saved", result.filename));
    } catch (error) {
      setStatus(error.message || t("htmlFailedRetry"), "error");
    } finally { toggleButtons(false); }
  }

  async function pickContent() {
    try {
      var result = await sendToPage({ type: "MDHTML_START_PICKER" });
      if (!result || !result.ok) throw new Error(t("pickerFailed"));
      window.close();
    } catch (error) { setStatus(error.message, "error"); }
  }

  async function openFeedback() {
    var feedbackUrl = new URL(api.runtime.getURL("feedback.html"));
    if (currentTab) {
      feedbackUrl.searchParams.set("title", (currentTab.title || "").slice(0, 200));
      feedbackUrl.searchParams.set("url", (currentTab.url || "").slice(0, 1200));
    }
    await api.tabs.create({ url: feedbackUrl.href });
    window.close();
  }

  async function init() {
    var tabs = await api.tabs.query({ active: true, currentWindow: true });
    currentTab = tabs[0];
    if (!currentTab) throw new Error(t("noTab"));
    $("pageTitle").textContent = currentTab.title || t("untitled");
    $("pageUrl").textContent = safeHost(currentTab.url);
    if (currentTab.favIconUrl) {
      $("favicon").src = currentTab.favIconUrl;
      $("favicon").hidden = false;
      $("fallbackIcon").hidden = true;
    }
    var saved = await api.storage.local.get(["scope", "metadata", "cleanContent"]);
    if (saved.scope) $("scope").value = saved.scope;
    if (typeof saved.metadata === "boolean") $("metadata").checked = saved.metadata;
    if (typeof saved.cleanContent === "boolean") $("cleanContent").checked = saved.cleanContent;
    if (forbidden(currentTab.url)) {
      setStatus(t("protectedPage"), "error");
      toggleButtons(true);
      $("pickContent").disabled = true;
      return;
    }
    var info = await sendToPage({ type: "MDHTML_INSPECT" });
    $("selectionOption").disabled = !(info && info.hasSelection);
    $("pickedOption").disabled = !(info && info.hasPicked);
    if (($("scope").value === "selection" && $("selectionOption").disabled) || ($("scope").value === "picked" && $("pickedOption").disabled)) {
      $("scope").value = "main";
    }
    await prepare();
  }

  $("scope").addEventListener("change", prepare);
  $("metadata").addEventListener("change", prepare);
  $("cleanContent").addEventListener("change", prepare);
  $("filename").addEventListener("input", function () { filenameTouched = true; });
  $("saveMarkdown").addEventListener("click", saveMarkdown);
  $("copyMarkdown").addEventListener("click", copyMarkdown);
  $("saveHtml").addEventListener("click", saveHtml);
  $("pickContent").addEventListener("click", pickContent);
  $("openFeedback").addEventListener("click", function () {
    openFeedback().catch(function () { setStatus(t("feedbackOpenFailed"), "error"); });
  });
  if (!/Mac/i.test(navigator.platform)) $("shortcut").textContent = t("shortcutOther");
  init().catch(function (error) { setStatus(error.message || t("cannotReadTab"), "error"); toggleButtons(true); });
})();
