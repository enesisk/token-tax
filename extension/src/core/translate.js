/*
 * Çeviri hattı: maskele -> çevir -> geri koy -> doğrula -> (gerekirse) parça parça yedek çeviri.
 *
 * Sağlayıcılar:
 *   chrome  Chrome'un yerleşik, cihaz içi Translator API'si. Ücretsiz, anahtar yok, veri cihazdan çıkmaz.
 *   deepl   DeepL API (kullanıcının kendi anahtarı; ":fx" ile biten anahtar = ücretsiz plan)
 *   google  Google Cloud Translation v2 (kullanıcının kendi anahtarı)
 *
 * Bu dosya DOM'a dokunmaz; bağımlılıklar dışarıdan verilir (testte sahteleri verilir).
 */
(function (root) {
  "use strict";
  const { mask, unmask, splitForFallback } = root.TT.mask;

  const FORMAT = { chrome: "plain", deepl: "xml", google: "xml", echo: "plain" };

  /**
   * @param {{
   *   provider: () => string,
   *   chrome: (texts: string[], from: string, to: string) => Promise<string[]>,
   *   remote: (provider: string, texts: string[], from: string, to: string) => Promise<string[]>,
   * }} deps
   */
  function createTranslator(deps) {
    const fmt = () => FORMAT[deps.provider()] || "plain";

    async function raw(texts, from, to) {
      if (!texts.length) return [];
      const p = deps.provider();
      if (p === "chrome") return deps.chrome(texts, from, to);
      if (p === "echo") return texts.map((t) => t); // test/teşhis amaçlı
      return deps.remote(p, texts, from, to);
    }

    /** Kullanıcı mesajı gibi düz metin. */
    async function text(input, from, to, glossary) {
      const format = fmt();
      const m = mask(input, { glossary, format });
      if (!m.text.replace(/TTX\d+|<x id="\d+"\/>|<br\/>/g, "").trim()) return { text: input, fallback: false, slots: m.slots.length, skipped: true };
      const [out] = await raw([m.text], from, to);
      const u = unmask(out, m.slots, format);
      if (u.ok) return { text: tidy(u.text), fallback: false, slots: m.slots.length };

      // Yedek: yer tutucu kaybolduysa sadece düzyazı parçalarını ayrı ayrı çevir
      const mp = mask(input, { glossary, format: "plain" });
      const sp = splitForFallback(mp.text, mp.slots);
      const pieces = format === "xml" ? sp.pieces.map((s) => root.TT.mask.escXml(s).replace(/\n/g, "<br/>")) : sp.pieces;
      let tr = await raw(pieces, from, to);
      if (format === "xml") tr = tr.map((s) => root.TT.mask.unescXml(s.replace(/<br\s*\/?>/g, "\n").replace(/<\/?[a-z][^>]*>/gi, "")));
      return { text: tidy(sp.rebuild(tr)), fallback: true, slots: m.slots.length };
    }

    /** Birden fazla önceden işaretlenmiş blok (cevap çevirisi). */
    async function blocks(markups, from, to) {
      const out = [];
      for (let i = 0; i < markups.length; i += 40) out.push(...(await raw(markups.slice(i, i + 40), from, to)));
      return out;
    }

    return { text, blocks, format: fmt, raw };
  }

  // Sadece baş/son boşluk: kod blokları geri konduktan sonra çalıştığı için içeriğe dokunmaz.
  function tidy(s) {
    return s.trim();
  }

  const api = { createTranslator, FORMAT };
  root.TT = root.TT || {};
  root.TT.translate = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
