const test = require("node:test");
const assert = require("node:assert/strict");
const { loadCore, readCorpus } = require("./helpers");
const TT = loadCore();

test("paralel setteki her Türkçe metin 'tr', her İngilizce metin 'en'", () => {
  for (const c of readCorpus()) {
    assert.equal(TT.lang.detect(c.tr).lang, "tr", `TR yanlış: ${c.id}`);
    assert.equal(TT.lang.detect(c.en).lang, "en", `EN yanlış: ${c.id}`);
  }
});

test("kodlu karışık metin Türkçe sayılır, kod oylamaya girmez", () => {
  const t = "Şu kod neden çalışmıyor?\n```js\nconst total = items.reduce((a, b) => a + b.price);\nconsole.log(total)\n```";
  assert.equal(TT.lang.detect(t).lang, "tr");
});

test("kısa ve belirsiz metinler 'unknown' (dokunulmaz)", () => {
  assert.equal(TT.lang.detect("ok").lang, "unknown");
  assert.equal(TT.lang.detect("```\nfoo()\n```").lang, "unknown");
  assert.equal(TT.lang.detect("").lang, "unknown");
});

test("İtalyanca ve İspanyolca ayırt edilir", () => {
  assert.equal(TT.lang.detect("Ciao, puoi spiegarmi perché questo codice non funziona? Grazie mille.").lang, "it");
  assert.equal(TT.lang.detect("Hola, ¿puedes explicarme por qué este código no funciona? Muchas gracias.").lang, "es");
});

test("ASCII'ye dökülmüş Türkçe de çoğunlukla yakalanır", () => {
  assert.equal(TT.lang.detect("bu kod neden calismiyor, bana yardim eder misin").lang, "tr");
});
