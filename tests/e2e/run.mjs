// Uçtan uca test: eklentiyi gerçek Chrome'a yükler, sahte ChatGPT/Claude sayfalarında çalıştırır.
//   node tests/e2e/run.mjs            (CHROME_PATH ile Chrome for Testing yolu verilebilir)
// Gereken: Chrome for Testing (markalı Chrome 137+ --load-extension'ı desteklemiyor), openssl, 443 portu.
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { startServer } from "./server.mjs";
import { SCENARIOS } from "./mock/scenarios.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const EXT = path.resolve(here, "../../extension");
const SHOTS = path.resolve(here, "../../docs/img");
fs.mkdirSync(SHOTS, { recursive: true });

// --- sertifika ---
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tt-e2e-"));
execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "2", "-subj", "/CN=tt-e2e",
  "-addext", "subjectAltName=DNS:chatgpt.com,DNS:claude.ai,DNS:api-free.deepl.com",
  "-keyout", path.join(tmp, "key.pem"), "-out", path.join(tmp, "cert.pem")], { stdio: "ignore" });
const { server, log, unknown } = await startServer({ key: fs.readFileSync(path.join(tmp, "key.pem")), cert: fs.readFileSync(path.join(tmp, "cert.pem")) });

const ctx = await chromium.launchPersistentContext(path.join(tmp, "profile"), {
  executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  headless: true,
  viewport: { width: 1100, height: 900 },
  args: [
    `--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`,
    "--host-resolver-rules=MAP chatgpt.com 127.0.0.1, MAP claude.ai 127.0.0.1, MAP api-free.deepl.com 127.0.0.1",
    "--ignore-certificate-errors", "--no-proxy-server", "--disable-blink-features=TranslationAPI", "--no-first-run", "--lang=tr-TR",
  ],
});

let passed = 0;
const results = [];
async function step(name, fn) {
  const t0 = Date.now();
  try { await fn(); passed++; results.push(`✓ ${name} (${Date.now() - t0} ms)`); console.log(`✓ ${name}`); }
  catch (e) {
    const pill = await globalThis.__page?.evaluate(() => document.querySelector(".tt-pill")?.textContent).catch(() => null);
    results.push(`✗ ${name}: ${e.message}`); console.error(`✗ ${name}\n   pill: ${pill}\n`, e); throw e;
  }
}

try {
  const sw = ctx.serviceWorkers()[0] || (await ctx.waitForEvent("serviceworker"));
  const extId = new URL(sw.url()).host;
  await new Promise((r) => setTimeout(r, 800));
  for (const p of ctx.pages()) if (p.url().startsWith("chrome-extension://")) await p.close(); // hoş geldin sekmesi

  const setSettings = (patch) => sw.evaluate(async (patch) => {
    const { settings } = await chrome.storage.local.get("settings");
    await chrome.storage.local.set({ settings: { ...settings, ...patch } });
  }, patch);
  await setSettings({ provider: "deepl", deeplKey: "e2e-test:fx", glossary: "Trendyol\nAcar Home" });

  const page = await ctx.newPage();
  globalThis.__page = page;
  const typeAndSend = async (text, key = "Enter") => {
    const ed = page.locator(".ProseMirror");
    await ed.click();
    await page.keyboard.insertText(text);
    await page.keyboard.press(key);
  };
  const submitted = () => page.evaluate(() => window.__submitted.slice());

  await step("Kurulumda varsayılan ayarlar yazıldı", async () => {
    const st = await sw.evaluate(() => chrome.storage.local.get(["settings", "stats"]));
    assert.equal(st.settings.enabled, true);
    assert.ok(st.stats && st.stats.since);
  });

  // ---------------- ChatGPT + DeepL ----------------
  await page.goto("https://chatgpt.com/");
  await step("ChatGPT: Türkçe mesaj Enter ile yakalanıp İngilizce gönderildi (DeepL yolu)", async () => {
    await typeAndSend(SCENARIOS.chatgpt.prompt);
    await page.waitForFunction(() => window.__submitted.length === 1, null, { timeout: 10000 });
    const [sent] = await submitted();
    assert.equal(sent,
      "Why does `items.reduce((a, b) => a + b.price)` return [object Object] in JavaScript? I want to calculate the total price in my Trendyol order report.");
  });
  await step("Kod, marka ve teknik terim çeviri servisine hiç gitmedi", async () => {
    const req = log.deepl.find((r) => r.dir === "tr>en");
    assert.ok(req, "DeepL'e TR>EN istek yok");
    const joined = req.text.join(" ");
    for (const s of ["items.reduce", "Trendyol", "JavaScript"]) assert.ok(!joined.includes(s), `${s} servise gitti`);
    assert.equal(req.tag_handling, "xml");
  });
  await step("Kullanıcı balonunda Türkçe orijinal gösteriliyor", async () => {
    const t = await page.locator(".tt-view.tt-user .tt-user-text").first().textContent({ timeout: 8000 });
    assert.equal(t, SCENARIOS.chatgpt.prompt);
  });
  await step("Akış bitince cevap Türkçeye çevrildi; kod bloğu ve satır içi kod korunuyor", async () => {
    const view = page.locator(".tt-view.tt-assistant").first();
    await view.waitFor({ timeout: 15000 });
    const text = await view.textContent();
    assert.match(text, /Sorun şu: reduce\(\) başlangıç değeri olmadan başlıyor/);
    assert.match(text, /reduce\(\) fonksiyonuna 0 başlangıç değeri ver:/);
    assert.equal(await view.locator("pre code").textContent(), "const total = items.reduce((sum, item) => sum + item.price, 0);");
    assert.equal(await view.locator("strong").textContent(), "[object Object]");
    assert.equal(await view.locator("li").count(), 2);
    assert.equal(await page.locator("[data-message-author-role=assistant] .markdown:not(.tt-translated)").isHidden(), true);
  });
  await step("Akış sırasında çeviri yapılmadı (yarım cevap çevrilmez)", async () => {
    const enToTr = log.deepl.filter((r) => r.dir === "en>tr");
    assert.equal(enToTr.length, 1, `beklenen 1 EN>TR isteği, gelen ${enToTr.length}`);
  });
  await page.waitForTimeout(1800); // token notu için sayım
  await page.screenshot({ path: path.join(SHOTS, "chatgpt-demo.png") });
  await step("EN/TR düğmesi orijinali gösteriyor", async () => {
    await page.locator(".tt-assistant .tt-toggle").click();
    assert.equal(await page.locator("[data-message-author-role=assistant] .markdown:not(.tt-translated)").isVisible(), true);
    await page.locator(".tt-assistant .tt-toggle").click();
    assert.equal(await page.locator("[data-message-author-role=assistant] .markdown:not(.tt-translated)").isHidden(), true);
  });

  await step("Zaten İngilizce yazılan mesaja dokunulmuyor", async () => {
    await page.waitForFunction(() => !window.__busy, null, { timeout: 15000 });
    await typeAndSend("Can you explain closures in JavaScript with a short example?");
    await page.waitForFunction(() => window.__submitted.length === 2);
    assert.equal((await submitted())[1], "Can you explain closures in JavaScript with a short example?");
  });

  await step("Alt+Enter: Türkçe mesaj çevrilmeden gönderiliyor", async () => {
    await page.waitForFunction(() => !window.__busy, null, { timeout: 15000 });
    await page.waitForTimeout(300);
    await typeAndSend("Bunu çevirmeden gönder lütfen.", "Alt+Enter");
    await page.waitForFunction(() => window.__submitted.length === 3);
    assert.equal((await submitted())[2], "Bunu çevirmeden gönder lütfen.");
  });

  await step("Çok satırlı mesaj (Shift+Enter) satır yapısını koruyor", async () => {
    await page.waitForFunction(() => !window.__busy, null, { timeout: 15000 });
    await page.waitForTimeout(300);
    const ed = page.locator(".ProseMirror");
    await ed.click();
    await page.keyboard.insertText("merhaba");
    await page.keyboard.press("Shift+Enter");
    await page.keyboard.press("Shift+Enter");
    await page.keyboard.insertText(SCENARIOS.chatgpt.prompt);
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => window.__submitted.length === 4);
    assert.equal((await submitted())[3],
      "hello\n\nWhy does `items.reduce((a, b) => a + b.price)` return [object Object] in JavaScript? I want to calculate the total price in my Trendyol order report.");
  });

  await step("Hatalı anahtar: mesaj gönderilmiyor, anlaşılır hata gösteriliyor", async () => {
    await page.waitForFunction(() => !window.__busy, null, { timeout: 15000 });
    await setSettings({ deeplKey: "yanlis-anahtar:fx" });
    await page.waitForTimeout(300);
    const before = (await submitted()).length;
    await typeAndSend("Bu mesaj gitmemeli çünkü anahtar yanlış.");
    const pill = page.locator(".tt-pill[data-kind=error]");
    await pill.waitFor({ timeout: 8000 });
    assert.match(await pill.textContent(), /DeepL anahtarı geçersiz/);
    assert.equal((await submitted()).length, before);
    await page.screenshot({ path: path.join(SHOTS, "error-state.png") });
    // kutuyu temizle
    await page.evaluate(() => { const v = window.__view; v.dispatch(v.state.tr.delete(0, v.state.doc.content.size)); });
    await setSettings({ deeplKey: "e2e-test:fx" });
  });

  await step("Önizleme modu: önce İngilizcesi kutuya yazılıyor, ikinci Enter'da gidiyor", async () => {
    await setSettings({ reviewBeforeSend: true });
    await page.waitForTimeout(300);
    const before = (await submitted()).length;
    await typeAndSend(SCENARIOS.chatgpt.prompt);
    await page.waitForFunction(() => document.querySelector(".ProseMirror").innerText.includes("Why does"), null, { timeout: 8000 });
    assert.equal((await submitted()).length, before);
    await page.locator(".ProseMirror").click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.waitForFunction((n) => window.__submitted.length === n + 1, before);
    assert.match((await submitted())[before], /^Why does/);
    await setSettings({ reviewBeforeSend: false });
  });

  await step("'İngilizce cevap iste' açıkken ek cümle gidiyor, balonda yine Türkçe görünüyor", async () => {
    await page.waitForFunction(() => !window.__busy, null, { timeout: 15000 });
    await setSettings({ askEnglishReply: true });
    await page.waitForTimeout(300);
    const before = (await submitted()).length;
    const views = await page.locator(".tt-view.tt-user").count();
    await typeAndSend(SCENARIOS.chatgpt.prompt);
    await page.waitForFunction((n) => window.__submitted.length === n + 1, before);
    assert.match((await submitted())[before], /\n\n\(Reply in English\.\)$/);
    const bubbles = page.locator(".tt-view.tt-user .tt-user-text");
    await page.waitForFunction((n) => document.querySelectorAll(".tt-view.tt-user").length === n + 1, views, { timeout: 8000 });
    assert.equal(await bubbles.last().textContent(), SCENARIOS.chatgpt.prompt);
    await setSettings({ askEnglishReply: false });
  });

  // ---------------- Claude + Chrome yerleşik çevirmen (köprü üzerinden) ----------------
  await setSettings({ provider: "chrome" });
  const deeplCountBefore = log.deepl.length;
  await page.goto("https://claude.ai/?fakeTranslator=1");
  await step("Claude: Chrome yerleşik çevirmen (sayfa köprüsü) ile TR→EN gönderildi", async () => {
    await typeAndSend(SCENARIOS.claude.prompt);
    await page.waitForFunction(() => window.__submitted.length === 1, null, { timeout: 10000 });
    assert.equal((await submitted())[0],
      "Can you write a short Instagram caption for Acar Home's porcelain dinnerware set for the New Year campaign? The tone should be warm but not over the top.");
    assert.equal(log.deepl.length, deeplCountBefore, "Chrome modunda ağ çağrısı yapılmamalı");
  });
  await step("Claude: araç kullanımıyla bölünmüş cevabın iki bloğu da çevrildi", async () => {
    const views = page.locator(".tt-view.tt-assistant");
    await page.waitForFunction(() => document.querySelectorAll(".tt-view.tt-assistant").length >= 2, null, { timeout: 15000 });
    assert.match(await views.nth(0).textContent(), /Önce yemek takımı paylaşımlarında/);
    await page.waitForFunction(() => /GPT tokenizer'ıyla tahmini/.test(document.body.textContent), null, { timeout: 5000 });
  });
  await step("Claude: cevap data-is-streaming=false olunca çevrildi (alıntı ve liste dahil)", async () => {
    const view = page.locator(".tt-view.tt-assistant").nth(1);
    await view.waitFor({ timeout: 15000 });
    const text = await view.textContent();
    assert.match(text, /Kullanabileceğin kısa bir metin:/);
    assert.match(text, /Bu yılbaşı, sofranı değer verdiğin insanlar için kur\./);
    assert.equal(await view.locator("blockquote").count(), 1);
    assert.equal(await view.locator("ol li").count(), 2);
    const userTr = await page.locator(".tt-view.tt-user .tt-user-text").first().textContent();
    assert.equal(userTr, SCENARIOS.claude.prompt);
  });
  await page.waitForTimeout(1800);
  await page.screenshot({ path: path.join(SHOTS, "claude-demo.png") });

  await step("Sayfa yenilenince geçmişteki kullanıcı mesajı yine Türkçe görünüyor (hafıza)", async () => {
    await page.evaluate(() => {
      // Gerçek sitede geçmiş yeniden yüklenir; burada aynı İngilizce balonu yeniden oluşturuyoruz
      const t = window.__submitted[0];
      sessionStorage.setItem("replay", t);
    });
    await page.reload();
    await page.evaluate(() => {
      const el = document.createElement("div");
      el.setAttribute("data-testid", "user-message");
      el.className = "turn user";
      for (const line of sessionStorage.getItem("replay").split("\n")) { const p = document.createElement("p"); p.textContent = line; el.appendChild(p); }
      document.getElementById("thread").appendChild(el);
    });
    const t = await page.locator(".tt-view.tt-user .tt-user-text").first().textContent({ timeout: 6000 });
    assert.equal(t, SCENARIOS.claude.prompt);
  });

  await step("İstatistikler gerçek token sayımıyla doldu", async () => {
    const { stats } = await sw.evaluate(() => chrome.storage.local.get("stats"));
    assert.ok(stats.prompts >= 4, `prompts=${stats.prompts}`);
    assert.ok(stats.responses >= 2, `responses=${stats.responses}`);
    assert.ok(stats.promptTokensNative > stats.promptTokensSent, "TR token > EN token olmalı");
    assert.ok(stats.replyTokensNative > stats.replyTokensEn, "TR cevap token > EN cevap token olmalı");
    assert.ok(stats.billedChars > 0);
    console.log("   istatistik:", JSON.stringify(stats));
  });

  await step("Açılır pencere ayarları ve tasarrufu gösteriyor", async () => {
    const pop = await ctx.newPage();
    // Ekran görüntüsü için: test Chrome'unda gerçek dil modeli indirilemiyor; "hazır" durumunu taklit et
    await pop.addInitScript(() => { window.Translator = { availability: async () => "available", create: async () => ({ translate: async (s) => s }) }; });
    await pop.setViewportSize({ width: 380, height: 900 });
    await pop.goto(`chrome-extension://${extId}/src/popup/popup.html`);
    await pop.waitForFunction(() => document.getElementById("savedPct").textContent.includes("%"));
    assert.equal(await pop.locator("#provider").inputValue(), "chrome");
    await pop.waitForFunction(() => document.getElementById("chromeStatus").textContent.includes("Hazır"));
    await pop.screenshot({ path: path.join(SHOTS, "popup.png"), fullPage: true });
    await pop.close();
  });

  const unk = [...unknown(), ...(await page.evaluate(() => window.__unknown || []))];
  await step("Sahte çevirmen sözlüğünde eksik metin kalmadı", async () => {
    assert.deepEqual(unk, []);
  });

  // En sonda: eklentiyi yeniden yüklemek diğer adımların bağlantısını da koparır.
  await step("Eklenti güncellenince açık sekme takılmıyor: uyarı çıkıyor, mesaj normal gidiyor", async () => {
    await page.bringToFront();
    const before = (await submitted()).length;
    await sw.evaluate(() => chrome.runtime.reload()).catch(() => {});
    await page.waitForTimeout(1500);
    await page.bringToFront();
    await typeAndSend("Bugün hava nasıl olacak, şemsiye almalı mıyım?");
    await page.waitForFunction((n) => window.__submitted.length === n + 1, before, { timeout: 8000 });
    assert.equal((await submitted()).at(-1), "Bugün hava nasıl olacak, şemsiye almalı mıyım?");
    assert.match(await page.locator(".tt-pill").textContent(), /sayfayı yenile/);
  });
} finally {
  await ctx.close().catch(() => {});
  server.close();
  fs.writeFileSync(path.join(here, "last-run.txt"), results.join("\n") + "\n");
  console.log(`\n${passed} adım geçti.`);
}
