/*
 * Mesaj kutusu (composer) işlemleri: metni oku, metni değiştir, gönder.
 * ChatGPT ve Claude ikisi de ProseMirror tabanlı contenteditable kullanıyor; eski sürümlerde textarea.
 */
(function (root) {
  "use strict";
  const { first } = root.TT.sites;

  function isEditable(el) {
    return !!el && (el.tagName === "TEXTAREA" || el.isContentEditable);
  }

  /** Olay hedefinden gerçek composer'ı bul. */
  function findComposer(site, target) {
    const byTarget = target && target.closest && target.closest(site.composer.join(","));
    if (byTarget) return byTarget;
    return first(document, site.composer);
  }

  function getText(el) {
    if (!el) return "";
    if (el.tagName === "TEXTAREA") return el.value;
    // innerText paragrafları \n ile verir; ProseMirror boş paragrafa <br> koyar
    const blocks = el.querySelectorAll(":scope > p, :scope > div, :scope > pre");
    if (blocks.length) return [...blocks].map((b) => (b.tagName === "PRE" ? "```\n" + b.innerText + "\n```" : b.innerText)).join("\n").replace(/\n{3,}/g, "\n\n");
    return el.innerText;
  }

  function setText(el, text) {
    el.focus();
    if (el.tagName === "TEXTAREA") {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
      setter.call(el, text);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    // ProseMirror: execCommand, editörün kendi beforeinput/input yolundan geçer; durum senkron kalır
    const sel = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(el);
    sel.removeAllRanges();
    sel.addRange(range);
    const lines = text.split("\n");
    let ok = true;
    lines.forEach((line, i) => {
      if (i > 0) ok = document.execCommand("insertParagraph") && ok;
      if (line) ok = document.execCommand("insertText", false, line) && ok;
    });
    if (!ok || getText(el).trim() !== text.trim()) {
      // Yedek: DOM'u doğrudan yaz + input olayı (editör bunu okur)
      el.innerHTML = "";
      for (const line of lines) {
        const p = document.createElement("p");
        if (line) p.textContent = line; else p.appendChild(document.createElement("br"));
        el.appendChild(p);
      }
      el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
    }
  }

  function findSend(site, composer) {
    const scope = (composer && (composer.closest("form") || composer.closest("fieldset"))) || document;
    const btn = first(scope, site.send) || first(document, site.send);
    return btn && !btn.disabled && btn.getAttribute("aria-disabled") !== "true" ? btn : null;
  }

  /** Göndermeyi dene: buton -> Enter olayı -> form.requestSubmit */
  async function submit(site, composer) {
    for (let i = 0; i < 20; i++) {
      // Buton, editör metni algılayınca etkinleşir; kısa bekleme
      const btn = findSend(site, composer);
      if (btn) { btn.click(); return "button"; }
      await new Promise((r) => setTimeout(r, 50));
    }
    composer.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true }));
    await new Promise((r) => setTimeout(r, 100));
    if (getText(composer).trim()) {
      const form = composer.closest("form");
      if (form && form.requestSubmit) { form.requestSubmit(); return "form"; }
    }
    return "enter";
  }

  const api = { isEditable, findComposer, getText, setText, submit, findSend };
  root.TT = root.TT || {};
  root.TT.composer = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
