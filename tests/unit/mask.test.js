const test = require("node:test");
const assert = require("node:assert/strict");
const { loadCore } = require("./helpers");
const { mask, unmask, splitForFallback } = loadCore().mask;

const SAMPLE = [
  "Şu kod neden hata veriyor: `const total = items.reduce((a, b) => a + b.price);`",
  "```js",
  "function x() {  return 1;  }",
  "```",
  "Detaylar https://example.com/a?b=1 adresinde, bana enes@example.com'dan yaz.",
  "Tablo adı orders, sütunlar customer_id ve order_date. ArrayList ile useEffect farkı? src/app.js dosyasında.",
  "Acar Home ürünlerini Trendyol'da {{kampanya}} ile @yusuf onaylasın.",
].join("\n");

test("korunacak her parça yer tutucuya dönüşür ve metinde kalmaz", () => {
  const m = mask(SAMPLE, { glossary: "Acar Home\nTrendyol" });
  for (const v of ["items.reduce", "function x()", "https://example.com", "enes@example.com", "customer_id", "order_date", "ArrayList", "useEffect", "src/app.js", "Acar Home", "Trendyol", "{{kampanya}}", "@yusuf"]) {
    assert.ok(!m.text.includes(v), `maskelenmedi: ${v}`);
    assert.ok(m.slots.some((s) => s.value.includes(v)), `slot yok: ${v}`);
  }
  // Türkçe ek, yer tutucunun dışında kalır
  assert.match(m.text, /TTX\d+'da/);
});

test("plain biçimde gidiş-dönüş birebir aynı metni verir", () => {
  const m = mask(SAMPLE, { glossary: ["Acar Home", "Trendyol"] });
  const u = unmask(m.text, m.slots, "plain");
  assert.equal(u.ok, true);
  assert.equal(u.text, SAMPLE);
});

test("xml biçimde gidiş-dönüş birebir aynı (kaçış ve satır sonları dahil)", () => {
  const src = "a < b && c > d\nikinci satır `x<y>` son";
  const m = mask(src, { format: "xml" });
  assert.ok(m.text.includes("&lt;") && m.text.includes("<br/>") && m.text.includes('<x id="0"/>'));
  const u = unmask(m.text, m.slots, "xml");
  assert.equal(u.ok, true);
  assert.equal(u.text, src);
});

test("çevirmen yer tutucuyu düşürürse ok=false ve eksik listesi döner", () => {
  const m = mask("Bunu `foo()` ve `bar()` ile dene", {});
  const broken = m.text.replace("TTX1", "");
  const u = unmask(broken, m.slots, "plain");
  assert.equal(u.ok, false);
  assert.deepEqual(u.missing, [1]);
});

test("çevirmenin araya koyduğu boşluk (T TX0) tolere edilir; xml'de <x id></x> biçimi de", () => {
  const m = mask("Bunu `foo()` ile dene", {});
  assert.equal(unmask("Try this with TT X0", m.slots, "plain").text, "Try this with `foo()`");
  const mx = mask("Bunu `foo()` ile dene", { format: "xml" });
  assert.equal(unmask('Try this with <x id="0"></x>', mx.slots, "xml").text, "Try this with `foo()`");
});

test("yedek bölme: sadece düzyazı parçaları çevrilir, korunanlar aynen döner", () => {
  const m = mask("Önce `npm i` yap, sonra https://x.dev adresine git.", {});
  const sp = splitForFallback(m.text, m.slots);
  assert.deepEqual(sp.pieces.map((s) => s.trim()), ["Önce", "yap, sonra", "adresine git."]);
  const out = sp.rebuild(["First", "run, then", "go to it."]);
  assert.equal(out, "First `npm i` run, then https://x.dev go to it.");
});

test("sözlük terimi kelimenin içindeyse eşleşmez", () => {
  const m = mask("Trendyolcu değil Trendyol", { glossary: "Trendyol" });
  assert.equal(m.slots.length, 1);
  assert.ok(m.text.startsWith("Trendyolcu"));
});
