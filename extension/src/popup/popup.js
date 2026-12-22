// Token Tax — açılır pencere (ayarlar, istatistik, deneme)
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const TT = globalThis.TT;
  let settings = {};

  if (new URLSearchParams(location.search).has("welcome")) {
    $("welcome").hidden = false;
    document.body.classList.add("page");
  }

  const fmt = (n) => Number(n || 0).toLocaleString("tr-TR");

  function renderStats(s = {}) {
    const native = (s.promptTokensNative || 0) + (s.replyTokensNative || 0);
    const actual = (s.promptTokensSent || 0) + (s.replyTokensEn || 0);
    const saved = Math.max(0, native - actual);
    $("savedPct").textContent = native ? `%${Math.round((saved / native) * 100)}` : "—";
    $("prompts").textContent = fmt(s.prompts);
    $("responses").textContent = fmt(s.responses);
    $("savedTokens").textContent = fmt(saved);
    $("billed").textContent = fmt(s.billedChars);
    $("statsHint").textContent = native
      ? `Türkçe yazışsaydın ${fmt(native)} token olacaktı; modele ${fmt(actual)} token gitti. Sayım GPT-4o/GPT-5 tokenizer'ıyla (o200k); Claude'daki mesajlar için tahminidir.`
      : "Henüz veri yok. Sayım o200k (GPT-4o/GPT-5) tokenizer'ıyla yapılır; Claude için tahminidir.";
  }

  function renderSettings() {
    $("enabled").checked = settings.enabled !== false;
    $("site-chatgpt").checked = settings.sites?.chatgpt !== false;
    $("site-claude").checked = settings.sites?.claude !== false;
    $("sourceLang").value = settings.sourceLang || "tr";
    $("provider").value = settings.provider || "chrome";
    $("deeplKey").value = settings.deeplKey || "";
    $("googleKey").value = settings.googleKey || "";
    $("translateResponses").checked = settings.translateResponses !== false;
    $("askEnglishReply").checked = !!settings.askEnglishReply;
    $("reviewBeforeSend").checked = !!settings.reviewBeforeSend;
    $("glossary").value = settings.glossary || "";
    providerUi();
  }

  async function save(patch) {
    settings = { ...settings, ...patch };
    await chrome.storage.local.set({ settings });
  }

  function providerUi() {
    const p = $("provider").value;
    $("chromeBox").hidden = p !== "chrome";
    $("deeplRow").hidden = p !== "deepl";
    $("googleRow").hidden = p !== "google";
    if (p === "chrome") checkChrome();
  }

  async function checkChrome() {
    const from = $("sourceLang").value;
    const a = await TT.chromeTranslator.availability(from, "en");
    const label = {
      available: "Hazır ✓ Çeviri bu bilgisayarda yapılır.",
      downloadable: "Dil modeli henüz indirilmedi.",
      downloading: "Dil modeli indiriliyor…",
      unavailable: "Bu cihaz/dil için yerleşik çevirmen yok. DeepL veya Google seçin.",
      unsupported: "Bu tarayıcıda yerleşik çevirmen yok (Chrome 138+ masaüstü gerekir). DeepL veya Google seçin.",
    }[a] || a;
    $("chromeStatus").textContent = label;
    $("download").hidden = !(a === "downloadable" || a === "downloading");
  }

  $("download").addEventListener("click", async () => {
    const from = $("sourceLang").value;
    TT.chromeTranslator.onProgress((p) => ($("chromeStatus").textContent = `İndiriliyor… %${Math.round(p * 100)}`));
    try {
      await TT.chromeTranslator.translate(["merhaba"], from, "en");
      await TT.chromeTranslator.translate(["hello"], "en", from);
      checkChrome();
    } catch (e) {
      $("chromeStatus").textContent = `İndirilemedi: ${e.message}`;
    }
  });

  // Ayar değişikliklerini anında kaydet
  $("enabled").addEventListener("change", (e) => save({ enabled: e.target.checked }));
  $("site-chatgpt").addEventListener("change", (e) => save({ sites: { ...settings.sites, chatgpt: e.target.checked } }));
  $("site-claude").addEventListener("change", (e) => save({ sites: { ...settings.sites, claude: e.target.checked } }));
  $("sourceLang").addEventListener("change", (e) => { save({ sourceLang: e.target.value }); providerUi(); });
  $("provider").addEventListener("change", (e) => { save({ provider: e.target.value }); providerUi(); });
  $("deeplKey").addEventListener("change", (e) => save({ deeplKey: e.target.value.trim() }));
  $("googleKey").addEventListener("change", (e) => save({ googleKey: e.target.value.trim() }));
  for (const id of ["translateResponses", "askEnglishReply", "reviewBeforeSend"]) $(id).addEventListener("change", (e) => save({ [id]: e.target.checked }));
  $("glossary").addEventListener("change", (e) => save({ glossary: e.target.value }));

  $("reset").addEventListener("click", () => chrome.runtime.sendMessage({ type: "tt:resetStats" }));

  const bg = (msg) => new Promise((res, rej) => chrome.runtime.sendMessage(msg, (r) => (r && r.error ? rej(new Error(r.error)) : res(r))));
  const translator = TT.translate.createTranslator({
    provider: () => settings.provider || "chrome",
    chrome: (t, f, to) => TT.chromeTranslator.translate(t, f, to),
    remote: (p, texts, from, to) => bg({ type: "tt:translate", provider: p, texts, from, to }).then((r) => r.result),
  });
  $("tryBtn").addEventListener("click", async () => {
    $("tryOut").textContent = "Çevriliyor…";
    try {
      const src = $("tryIn").value;
      const r = await translator.text(src, settings.sourceLang || "tr", "en", settings.glossary);
      const c = await bg({ type: "tt:count", texts: [src, r.text] });
      const [a, b] = c.counts;
      $("tryOut").textContent = `${r.text}\n\n${a} → ${b} token (${a ? Math.round((1 - b / a) * 100) : 0}% daha az)${r.fallback ? " · güvenli mod" : ""}`;
    } catch (e) {
      $("tryOut").textContent = `Hata: ${e.message}`;
    }
  });

  chrome.storage.local.get(["settings", "stats"]).then((v) => {
    settings = v.settings || {};
    renderSettings();
    renderStats(v.stats);
  });
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area === "local" && ch.stats) renderStats(ch.stats.newValue);
  });
})();
