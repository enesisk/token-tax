/*
 * Chrome yerleşik Translator API sarmalayıcısı (Chrome 138+, masaüstü).
 *   - Ücretsiz, API anahtarı yok, metin cihazdan çıkmaz.
 *   - Dil modeli ilk kullanımda indirilir (bir kullanıcı hareketi gerekir: tıklama/Enter).
 *
 * Content script'in "izole dünyasında" Translator görünmüyorsa, sayfa dünyasında çalışan
 * bridge-main.js'e CustomEvent ile sorar.
 */
(function (root) {
  "use strict";

  const cache = new Map();
  let progressCb = null;

  function native() {
    return typeof root.Translator !== "undefined" ? root.Translator : null;
  }

  async function viaNative(T, texts, from, to) {
    const key = `${from}>${to}`;
    if (!cache.has(key)) {
      cache.set(key, T.create({
        sourceLanguage: from,
        targetLanguage: to,
        monitor(m) {
          m.addEventListener("downloadprogress", (e) => progressCb && progressCb(e.loaded));
        },
      }).catch((e) => { cache.delete(key); throw e; }));
    }
    const tr = await cache.get(key);
    const out = [];
    for (const t of texts) {
      // Satır satır: model satır sonlarını her zaman korumaz
      const lines = String(t).split("\n");
      const done = [];
      for (const line of lines) done.push(line.trim() ? await tr.translate(line) : line);
      out.push(done.join("\n"));
    }
    return out;
  }

  let seq = 0;
  function viaBridge(texts, from, to) {
    const doc = root.document;
    if (!doc) return Promise.reject(new Error("Translator API yok"));
    const id = `tt${Date.now()}_${++seq}`;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { doc.removeEventListener("tt-bridge-response", on); reject(new Error("Çeviri köprüsü cevap vermedi")); }, 120000);
      function on(e) {
        let d = e.detail;
        if (typeof d === "string") d = JSON.parse(d);
        if (!d || d.id !== id) return;
        if (d.progress != null) { progressCb && progressCb(d.progress); return; }
        clearTimeout(timer);
        doc.removeEventListener("tt-bridge-response", on);
        d.error ? reject(new Error(d.error)) : resolve(d.result);
      }
      doc.addEventListener("tt-bridge-response", on);
      doc.dispatchEvent(new CustomEvent("tt-bridge-request", { detail: JSON.stringify({ id, texts, from, to }) }));
    });
  }

  async function translate(texts, from, to) {
    const T = native();
    if (T) return viaNative(T, texts, from, to);
    return viaBridge(texts, from, to);
  }

  /** 'available' | 'downloadable' | 'downloading' | 'unavailable' | 'unsupported' */
  async function availability(from, to) {
    const T = native();
    if (!T) return "unsupported";
    try { return await T.availability({ sourceLanguage: from, targetLanguage: to }); } catch { return "unavailable"; }
  }

  const api = { translate, availability, onProgress: (cb) => (progressCb = cb), _viaNative: viaNative };
  root.TT = root.TT || {};
  root.TT.chromeTranslator = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
