// Token Tax — arka plan (service worker, ES modülü)
// Görevleri: 1) DeepL/Google çağrıları  2) gerçek token sayımı (o200k = GPT-4o/GPT-5)  3) istatistik

import { deepl, google, billedChars } from "./providers.js";
import { countTokens } from "../../vendor/o200k.js";

export const DEFAULTS = {
  enabled: true,
  sites: { chatgpt: true, claude: true },
  provider: "chrome", // chrome | deepl | google
  deeplKey: "",
  googleKey: "",
  sourceLang: "tr",
  translateResponses: true,
  reviewBeforeSend: false,
  askEnglishReply: false,
  glossary: "",
};

export const EMPTY_STATS = {
  since: null,
  prompts: 0,
  responses: 0,
  promptTokensNative: 0, // kullanıcı Türkçe gönderseydi
  promptTokensSent: 0, // İngilizce gönderilen
  replyTokensEn: 0, // model İngilizce yazdı
  replyTokensNative: 0, // aynı cevabın Türkçesi (bizim çevirimiz)
  billedChars: 0, // ücretli sağlayıcıya giden karakter
  fallbacks: 0,
};

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  const cur = await chrome.storage.local.get(["settings", "stats"]);
  await chrome.storage.local.set({
    settings: { ...DEFAULTS, ...(cur.settings || {}), sites: { ...DEFAULTS.sites, ...((cur.settings || {}).sites || {}) } },
    stats: cur.stats || { ...EMPTY_STATS, since: new Date().toISOString() },
  });
  if (reason === "install") chrome.tabs.create({ url: chrome.runtime.getURL("src/popup/popup.html?welcome=1") });
});

async function getSettings() {
  const { settings } = await chrome.storage.local.get("settings");
  return { ...DEFAULTS, ...(settings || {}) };
}

// Aynı anda gelen istatistik güncellemelerini sırala (yarış durumu olmasın)
let statsQueue = Promise.resolve();
function addStats(delta) {
  statsQueue = statsQueue.then(async () => {
    const { stats } = await chrome.storage.local.get("stats");
    const s = { ...EMPTY_STATS, ...(stats || {}) };
    if (!s.since) s.since = new Date().toISOString();
    for (const [k, v] of Object.entries(delta)) s[k] = (s[k] || 0) + v;
    await chrome.storage.local.set({ stats: s });
  });
  return statsQueue;
}

async function handle(msg) {
  switch (msg.type) {
    case "tt:translate": {
      const st = await getSettings();
      const fn = msg.provider === "google" ? google : deepl;
      const key = msg.provider === "google" ? st.googleKey : st.deeplKey;
      const result = await fn(msg.texts, msg.from, msg.to, key);
      await addStats({ billedChars: billedChars(msg.texts, msg.provider) });
      return { result };
    }
    case "tt:count":
      return { counts: msg.texts.map((t) => countTokens(t)) };
    case "tt:stats":
      await addStats(msg.delta || {});
      return { ok: true };
    case "tt:resetStats":
      await chrome.storage.local.set({ stats: { ...EMPTY_STATS, since: new Date().toISOString() } });
      return { ok: true };
    default:
      throw new Error(`Bilinmeyen mesaj: ${msg.type}`);
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || typeof msg.type !== "string" || !msg.type.startsWith("tt:")) return false;
  handle(msg).then(sendResponse, (e) => sendResponse({ error: String((e && e.message) || e) }));
  return true; // asenkron cevap
});
