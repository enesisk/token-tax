const test = require("node:test");
const assert = require("node:assert/strict");
const { JSDOM } = require("jsdom");
const { loadCore } = require("./helpers");
const TT = loadCore();

function dom(html) {
  const d = new JSDOM(`<!doctype html><body><div id="c">${html}</div></body>`);
  return { doc: d.window.document, c: d.window.document.getElementById("c") };
}

test("blok bölme: kod bloğu atlanır, iç içe liste doğru ayrılır", () => {
  const { c } = dom(`<p>First <strong>bold</strong> line.</p><pre><code>const a = 1;</code></pre>
    <ul><li>Item one<ul><li>Nested</li></ul></li><li><p>Para in li</p></li></ul><h2>Title</h2>`);
  const blocks = TT.html.collectBlocks(c).map((b) => b.textContent.trim());
  assert.deepEqual(blocks, ["First bold line.", "Item one", "Nested", "Para in li", "Title"]);
  assert.ok(!blocks.some((b) => b.includes("const a")));
});

test("xml işaretleme: satır içi etiketler korunur, kod yer tutucu olur", () => {
  const { c } = dom(`<p>Use <code>map()</code> and <a href="https://x.dev">docs</a> &amp; <em>care</em>.</p>`);
  const m = TT.html.blockToMarkup(c.querySelector("p"), "xml");
  assert.equal(m.text, 'Use <x id="0"/> and <a href="https://x.dev">docs</a> &amp; <em>care</em>.');
  assert.equal(m.slots.length, 1);
});

test("çeviri geri DOM'a: güvenli etiketler kalır, script/olay öznitelikleri silinir", () => {
  const { doc, c } = dom(`<p>Use <code>map()</code> now.</p>`);
  const p = c.querySelector("p");
  const m = TT.html.blockToMarkup(p, "xml");
  const evil = '<x id="0"/> kullan <strong onclick="alert(1)">şimdi</strong><script>alert(2)</script><img src=x onerror=alert(3)><a href="javascript:alert(4)">bağlantı</a>.';
  const { fragment, ok } = TT.html.markupToFragment(doc, evil, m.slots, "xml");
  p.replaceChildren(fragment);
  assert.equal(ok, true);
  assert.equal(p.querySelector("code").textContent, "map()");
  assert.ok(p.querySelector("strong") && !p.querySelector("strong").hasAttribute("onclick"));
  assert.equal(p.querySelector("script"), null);
  assert.equal(p.querySelector("img"), null);
  assert.equal(p.querySelector("a").hasAttribute("href"), false);
  assert.match(p.textContent, /map\(\) kullan şimdibağlantı\./);
});

test("plain biçim: yer tutucu kaybolsa bile kod düğümü sona eklenir", () => {
  const { doc, c } = dom(`<p>Call <code>run()</code> first.</p>`);
  const p = c.querySelector("p");
  const m = TT.html.blockToMarkup(p, "plain");
  assert.equal(m.text, "Call TTX0 first.");
  const r = TT.html.markupToFragment(doc, "Önce çağır.", m.slots, "plain");
  assert.equal(r.ok, false);
  p.replaceChildren(r.fragment);
  assert.equal(p.querySelector("code").textContent, "run()");
});
