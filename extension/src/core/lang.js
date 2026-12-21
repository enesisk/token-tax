/*
 * Dil tespiti (kural tabanlı, ağ yok).
 * Amaç: Kullanıcının mesajı Türkçe mi (veya İtalyanca/İspanyolca), yoksa zaten İngilizce mi?
 * Kod blokları, satır içi kod ve URL'ler sayılmaz; "JavaScript'te bu neden çalışmıyor" gibi
 * karışık metinler doğru şekilde Türkçe sayılır.
 *
 * Hem eklentide (content script, popup) hem Node testlerinde çalışır.
 */
(function (root) {
  "use strict";

  const STOP = {
    tr: "ve veya ile bir bu şu o da de mi mı mu mü ne neden nasıl niye için gibi kadar daha çok en ama fakat ancak çünkü eğer ise değil var yok olan olarak sonra önce şimdi ben sen biz siz onlar bana sana beni seni bunu şunu bunun şunun benim senin bizim hangi hangisi nerede zaman her hiç bazı tüm bütün yani artık hem hep sadece misin musun mısın müsün miyim muyum lütfen teşekkürler merhaba istiyorum yapabilir yardım et eder olur oldu olsun gerekiyor lazım yaz anlat açıkla".split(" "),
    en: "the and or a an to of in on for with is are was were be been it this that these those what why how which who when where can could would should will do does did not no yes i you we they my your our their me us them as at by from about into than then there here if but so just also please".split(" "),
    it: "il lo la gli le un una uno di da in su per con che non è sono come perché quando dove cosa mi ti ci vi del della dei delle nel nella al alla anche ma se più molto questo questa grazie vorrei puoi".split(" "),
    es: "el la los las un una unos unas de del en y o que no es son como por para con se su sus al lo más pero muy este esta qué cómo cuándo dónde porque también gracias quiero puedes".split(" "),
  };
  const SETS = Object.fromEntries(Object.entries(STOP).map(([k, v]) => [k, new Set(v)]));

  // Dile özgü harfler (Türkçede ç/ö/ü başka dillerde de var, ama ğ/ş/ı/İ neredeyse kesin işaret).
  const STRONG = { tr: /[ğĞşŞıİ]/g, it: /[àèìòù]/g, es: /[ñ¿¡áéíóú]/g };
  const WEAK = { tr: /[çÇöÖüÜ]/g };

  function stripNonProse(text) {
    return String(text || "")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/`[^`\n]*`/g, " ")
      .replace(/https?:\/\/\S+/g, " ")
      .replace(/\S+@\S+\.\S+/g, " ");
  }

  /**
   * @param {string} text
   * @returns {{lang: 'tr'|'en'|'it'|'es'|'unknown', scores: Object<string, number>, words: number}}
   */
  function detect(text) {
    const prose = stripNonProse(text);
    const words = (prose.toLocaleLowerCase("tr").match(/[\p{L}']+/gu) || [])
      .map((w) => w.split("'")[0]) // "JavaScript'te" -> "javascript"
      .filter(Boolean);
    const scores = { tr: 0, en: 0, it: 0, es: 0 };
    for (const w of words) for (const k in SETS) if (SETS[k].has(w)) scores[k] += 1;
    for (const k in STRONG) scores[k] += 1.5 * ((prose.match(STRONG[k]) || []).length);
    scores.tr += 0.5 * ((prose.match(WEAK.tr) || []).length);
    // Türkçe ek yapısı: -yor, -mak/-mek, -lar/-ler, -dır gibi sonlar
    for (const w of words) if (/(yor|yorum|mak|mek|ları|leri|lar|ler|dır|dir|miş|muş|acak|ecek|sın|sin|ım|im)$/.test(w) && w.length > 4) scores.tr += 0.4;

    const total = Object.values(scores).reduce((a, b) => a + b, 0);
    if (words.length === 0 || total < 1) return { lang: "unknown", scores, words: words.length };
    const [best, bestScore] = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
    // En az %40 pay ve ikinciye göre belirgin fark
    const share = bestScore / total;
    return { lang: share >= 0.4 ? best : "unknown", scores, words: words.length };
  }

  const api = { detect, stripNonProse };
  root.TT = root.TT || {};
  root.TT.lang = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
