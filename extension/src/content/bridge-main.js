/*
 * Sayfa ("MAIN") dünyasında çalışan küçük köprü.
 * Bazı Chrome sürümlerinde Translator API, eklentinin izole dünyasında görünmeyebilir;
 * o durumda content script buraya CustomEvent ile sorar. Bu dosya sadece çeviri yapar,
 * başka hiçbir şeye dokunmaz.
 */
(() => {
  "use strict";
  if (window.__ttBridge) return;
  window.__ttBridge = true;
  const cache = new Map();
  const reply = (obj) => document.dispatchEvent(new CustomEvent("tt-bridge-response", { detail: JSON.stringify(obj) }));

  document.addEventListener("tt-bridge-request", async (e) => {
    let req;
    try { req = JSON.parse(e.detail); } catch { return; }
    const { id, texts, from, to } = req || {};
    if (!id || !Array.isArray(texts)) return;
    try {
      if (typeof Translator === "undefined") throw new Error("Bu tarayıcıda yerleşik çevirmen (Translator API) yok. Chrome 138+ masaüstü gerekiyor; ya da ayarlardan DeepL/Google seçin.");
      const key = `${from}>${to}`;
      if (!cache.has(key)) {
        cache.set(key, Translator.create({
          sourceLanguage: from, targetLanguage: to,
          monitor(m) { m.addEventListener("downloadprogress", (ev) => reply({ id, progress: ev.loaded })); },
        }).catch((err) => { cache.delete(key); throw err; }));
      }
      const tr = await cache.get(key);
      const result = [];
      for (const t of texts) {
        const lines = String(t).split("\n");
        const out = [];
        for (const line of lines) out.push(line.trim() ? await tr.translate(line) : line);
        result.push(out.join("\n"));
      }
      reply({ id, result });
    } catch (err) {
      reply({ id, error: String((err && err.message) || err) });
    }
  });
})();
