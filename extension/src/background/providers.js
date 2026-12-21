// Uzak çeviri sağlayıcıları (service worker'da çalışır; content script'ten CORS'a takılmadan istek atar).
// Anahtarlar sadece chrome.storage.local'da durur ve sadece ilgili servise gönderilir.

const DEEPL_TARGET = { en: "EN-US", tr: "TR", it: "IT", es: "ES", de: "DE", fr: "FR" };

export class ProviderError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function deepl(texts, from, to, key, fetchImpl = fetch) {
  if (!key) throw new ProviderError("DeepL API anahtarı girilmemiş (eklenti ayarları).");
  const url = key.trim().endsWith(":fx") ? "https://api-free.deepl.com/v2/translate" : "https://api.deepl.com/v2/translate";
  const res = await fetchImpl(url, {
    method: "POST",
    headers: { Authorization: `DeepL-Auth-Key ${key.trim()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      text: texts,
      source_lang: from.toUpperCase(),
      target_lang: DEEPL_TARGET[to] || to.toUpperCase(),
      tag_handling: "xml",
      ignore_tags: ["x"],
      preserve_formatting: true,
    }),
  });
  if (!res.ok) {
    const msg = { 403: "DeepL anahtarı geçersiz.", 456: "DeepL aylık karakter kotası doldu.", 429: "DeepL: çok fazla istek, biraz bekleyin." }[res.status];
    throw new ProviderError(msg || `DeepL hatası (${res.status})`, res.status);
  }
  const data = await res.json();
  return data.translations.map((t) => t.text);
}

export async function google(texts, from, to, key, fetchImpl = fetch) {
  if (!key) throw new ProviderError("Google Cloud Translation API anahtarı girilmemiş (eklenti ayarları).");
  const res = await fetchImpl(`https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(key.trim())}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ q: texts, source: from, target: to, format: "html" }),
  });
  if (!res.ok) throw new ProviderError(res.status === 403 || res.status === 400 ? "Google anahtarı geçersiz ya da API etkin değil." : `Google hatası (${res.status})`, res.status);
  const data = await res.json();
  return data.data.translations.map((t) => t.translatedText);
}

/** Faturalanan karakter: iki servis de gönderilen karakteri sayar (DeepL etiketleri saymaz, Google sayar). */
export function billedChars(texts, provider) {
  const s = texts.join("");
  return provider === "deepl" ? s.replace(/<[^>]+>/g, "").length : s.length;
}
