/*
 * Koruma (maskeleme): çeviriye GİRMEMESİ gereken parçaları yer tutucuya çevirir.
 *
 * Korunanlar (sırayla):
 *   1. ``` kod blokları ```          -> hiç çeviriye gönderilmez (para da ödenmez)
 *   2. `satır içi kod`
 *   3. URL ve e-posta adresleri
 *   4. Kullanıcı sözlüğü (marka, ürün, kişi adı: "Acar Home", "Trendyol" ...)
 *   5. Teknik tanımlayıcılar: snake_case, camelCase, PascalCase (ArrayList), dosya yolları (src/app.js)
 *   6. {{değişken}}, ${şablon}, @kullanıcı
 *
 * İki yer tutucu biçimi var:
 *   - "plain": TTX0, TTX1 ... (düz metin çeviricileri için: Chrome yerleşik Translator)
 *   - "xml":   <x id="0"/>   (DeepL tag_handling=xml, Google format=html)
 * Çeviriden sonra unmask() her yer tutucunun yerinde olup olmadığını denetler; kaybolan
 * varsa çağıran taraf "parça parça çeviri" yedeğine geçer.
 */
(function (root) {
  "use strict";

  const RULES = [
    ["codeblock", /```[\s\S]*?```/g],
    ["code", /`[^`\n]+`/g],
    ["url", /\bhttps?:\/\/[^\s<>"')\]]+/g],
    ["email", /\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g],
    // glossary buraya dinamik eklenir
    ["template", /\{\{[^}]+\}\}|\$\{[^}]+\}/g],
    ["mention", /(^|\s)@[\w.-]+/g],
    ["path", /\b(?:[\w.-]+\/)+[\w.-]+\.\w{1,6}\b/g],
    ["snake", /\b[A-Za-z][A-Za-z0-9]*_[A-Za-z0-9_]+\b/g],
    ["camel", /\b[a-z]+[A-Z][A-Za-z0-9]*\b/g],
    ["pascal", /\b[A-Z][a-z0-9]+[A-Z][A-Za-z0-9]*\b/g],
    ["call", /\b[A-Za-z_][\w.]*\(\)/g], // reduce(), Array.from()
  ];

  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  function glossaryRule(glossary) {
    const terms = (Array.isArray(glossary) ? glossary : String(glossary || "").split(/[\n,]/))
      .map((t) => t.trim())
      .filter((t) => t.length > 1)
      .sort((a, b) => b.length - a.length);
    if (!terms.length) return null;
    // Unicode harf sınırları: "Trendyol'daki" içindeki "Trendyol" eşleşir, "Trendyolcu" eşleşmez değil (ek kalır, sorun değil)
    return ["glossary", new RegExp(`(?<![\\p{L}\\p{N}])(?:${terms.map(escRe).join("|")})(?![\\p{L}\\p{N}])`, "gu")];
  }

  const PLAIN = (i) => `TTX${i}`;
  const XML = (i) => `<x id="${i}"/>`;
  const escXml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const unescXml = (s) =>
    s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0*39;|&apos;/g, "'")
      .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
      .replace(/&amp;/g, "&");

  /**
   * @param {string} text
   * @param {{glossary?: string|string[], format?: 'plain'|'xml'}} [opts]
   * @returns {{text: string, slots: {kind: string, value: string}[], format: string}}
   */
  function mask(text, opts = {}) {
    const format = opts.format || "plain";
    const rules = RULES.slice();
    const g = glossaryRule(opts.glossary);
    if (g) rules.splice(4, 0, g);

    // Önce korunacak aralıkları bul (çakışanlarda önce gelen kural kazanır)
    const taken = [];
    const overlaps = (a, b) => taken.some(([s, e]) => a < e && b > s);
    for (const [kind, re] of rules) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(text))) {
        let start = m.index, value = m[0];
        if (kind === "mention" && /^\s/.test(value)) { start += 1; value = value.slice(1); }
        const end = start + value.length;
        if (!value || overlaps(start, end)) continue;
        taken.push([start, end, kind, value]);
        if (m[0].length === 0) re.lastIndex++;
      }
    }
    taken.sort((a, b) => a[0] - b[0]);

    const slots = [];
    let out = "", pos = 0;
    const put = (s) => (out += format === "xml" ? escXml(s) : s);
    for (const [s, e, kind, value] of taken) {
      put(text.slice(pos, s));
      out += format === "xml" ? XML(slots.length) : PLAIN(slots.length);
      slots.push({ kind, value });
      pos = e;
    }
    put(text.slice(pos));
    if (format === "xml") out = out.replace(/\n/g, "<br/>");
    return { text: out, slots, format };
  }

  /**
   * Çevrilmiş metindeki yer tutucuları geri koyar.
   * opts.keepMarkup: true ise (cevap HTML'i çevrilirken) etiketler ve kaçışlar olduğu gibi kalır.
   * @returns {{text: string, ok: boolean, missing: number[], duplicated: number[]}}
   */
  function unmask(translated, slots, format = "plain", opts = {}) {
    const seen = new Map();
    let s = String(translated);
    const re = format === "xml"
      ? /<x\s+id\s*=\s*"(\d+)"\s*\/?>(?:\s*<\/x>)?/g
      : /T\s?T\s?X\s?(\d+)/g; // çevirmen araya boşluk koyarsa da yakala
    s = s.replace(re, (_, n) => {
      const i = +n;
      seen.set(i, (seen.get(i) || 0) + 1);
      return slots[i] ? `\u0000${i}\u0000` : "";
    });
    if (format === "xml" && !opts.keepMarkup) s = unescXml(s.replace(/<br\s*\/?>(?:<\/br>)?/g, "\n").replace(/<\/?[a-z][^>]*>/gi, ""));
    s = s.replace(/\u0000(\d+)\u0000/g, (_, n) => slots[+n].value);
    const missing = slots.map((_, i) => i).filter((i) => !seen.has(i));
    const duplicated = [...seen].filter(([, c]) => c > 1).map(([i]) => i);
    return { text: s, ok: missing.length === 0 && duplicated.length === 0, missing, duplicated };
  }

  /**
   * Yedek yol: maskelenmiş metni yer tutucularından böl; sadece düzyazı parçalarını çevir.
   * Bağlam biraz kaybolur ama korunan hiçbir şey bozulamaz.
   * @param {string} maskedPlain  mask(..., {format:'plain'}).text
   * @returns {{pieces: string[], rebuild: (translatedPieces: string[]) => string}}
   */
  function splitForFallback(maskedPlain, slots) {
    const parts = maskedPlain.split(/(TTX\d+)/);
    const pieces = [], map = [];
    parts.forEach((p, idx) => {
      if (/^TTX\d+$/.test(p)) return;
      if (p.trim()) { map.push(idx); pieces.push(p); }
    });
    return {
      pieces,
      rebuild(translated) {
        const out = parts.slice();
        map.forEach((idx, k) => {
          const lead = parts[idx].match(/^\s*/)[0], trail = parts[idx].match(/\s*$/)[0];
          out[idx] = lead + String(translated[k]).trim() + trail;
        });
        return out.map((p) => (/^TTX(\d+)$/.test(p) ? slots[+p.slice(3)].value : p)).join("");
      },
    };
  }

  const api = { mask, unmask, splitForFallback, escXml, unescXml, PLAIN, XML };
  root.TT = root.TT || {};
  root.TT.mask = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
