const test = require("node:test");
const assert = require("node:assert/strict");
const { loadCore } = require("./helpers");
const TT = loadCore();

// Basit sahte çevirmen: bilinen ifadeleri değiştirir, yer tutucuları korur
const DICT = [["Bunu", "Try this"], ["ile dene", "with"], ["neden çalışmıyor", "why doesn't it work"], ["ve", "and"]];
const fake = (t) => DICT.reduce((s, [a, b]) => s.split(a).join(b), t);

test("chrome (plain) sağlayıcı: maskele → çevir → geri koy", async () => {
  const tr = TT.translate.createTranslator({ provider: () => "chrome", chrome: async (texts) => texts.map(fake), remote: null });
  const r = await tr.text("Bunu `foo()` ile dene", "tr", "en", "");
  assert.equal(r.text, "Try this `foo()` with");
  assert.equal(r.fallback, false);
});

test("uzak (xml) sağlayıcı: <x id/> ile gidip gelir", async () => {
  let seen;
  const tr = TT.translate.createTranslator({ provider: () => "deepl", chrome: null, remote: async (p, texts) => { seen = texts; return texts.map(fake); } });
  const r = await tr.text("Bunu `a<b>` ile dene\nikinci", "tr", "en", "");
  assert.match(seen[0], /<x id="0"\/>/);
  assert.match(seen[0], /<br\/>/);
  assert.equal(r.text, "Try this `a<b>` with\nikinci");
});

test("yer tutucuyu yutan çevirmende güvenli moda geçer, kod kaybolmaz", async () => {
  const lossy = async (texts) => texts.map((t) => fake(t).replace(/TTX\d+/g, ""));
  const tr = TT.translate.createTranslator({ provider: () => "chrome", chrome: lossy, remote: null });
  const r = await tr.text("Bunu `foo()` ile dene", "tr", "en", "");
  assert.equal(r.fallback, true);
  assert.ok(r.text.includes("`foo()`"));
  assert.ok(r.text.startsWith("Try this"));
});

test("sadece koddan oluşan mesaj çevrilmez", async () => {
  let called = false;
  const tr = TT.translate.createTranslator({ provider: () => "chrome", chrome: async (t) => { called = true; return t; }, remote: null });
  const r = await tr.text("```\nnpm run build\n```", "tr", "en", "");
  assert.equal(called, false);
  assert.equal(r.skipped, true);
});

test("Chrome Translator sarmalayıcı satır satır çevirir ve örneği önbelleğe alır", async () => {
  let creates = 0;
  globalThis.Translator = {
    availability: async () => "available",
    create: async () => { creates++; return { translate: async (s) => `[${s}]` }; },
  };
  const out = await TT.chromeTranslator.translate(["a\n\nb", "c"], "tr", "en");
  assert.deepEqual(out, ["[a]\n\n[b]", "[c]"]);
  await TT.chromeTranslator.translate(["d"], "tr", "en");
  assert.equal(creates, 1);
  assert.equal(await TT.chromeTranslator.availability("tr", "en"), "available");
  delete globalThis.Translator;
});
