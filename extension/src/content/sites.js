/*
 * Site tanımları. ChatGPT ve Claude arayüzlerini sık değiştirir; bu yüzden her alan için
 * birkaç aday seçici var, ilk eşleşen kullanılır. Bir şey bozulursa düzeltilecek tek yer burası.
 * (Seçicilerin son kontrol tarihi: Aralık 2026)
 */
(function (root) {
  "use strict";

  const SITES = {
    chatgpt: {
      hosts: ["chatgpt.com", "chat.openai.com"],
      composer: ["#prompt-textarea", "div.ProseMirror[contenteditable='true']", "form textarea"],
      send: ["[data-testid='send-button']", "#composer-submit-button", "button[aria-label*='Send' i]", "button[aria-label*='Gönder' i]", "form button[type='submit']"],
      user: ["[data-message-author-role='user']"],
      userContent: [".whitespace-pre-wrap", "[data-message-content]"],
      assistant: ["[data-message-author-role='assistant']"],
      assistantContent: [".markdown", "[class*='markdown']"],
      streaming: ["[data-testid='stop-button']", "button[aria-label*='Stop' i]", "button[aria-label*='Durdur' i]"],
    },
    claude: {
      hosts: ["claude.ai"],
      composer: ["div.ProseMirror[contenteditable='true']", "[data-testid='chat-input'] [contenteditable='true']", "fieldset [contenteditable='true']"],
      send: ["button[aria-label='Send message']", "button[aria-label*='Send' i]", "button[aria-label*='Gönder' i]", "fieldset button[type='submit']"],
      user: ["[data-testid='user-message']"],
      userContent: [],
      assistant: [".font-claude-response", "[data-testid='assistant-message']"],
      assistantContent: [".standard-markdown", ".progressive-markdown", "[class*='markdown']"],
      streaming: ["[data-is-streaming='true']", "button[aria-label*='Stop' i]"],
    },
  };

  function siteFor(host) {
    for (const [id, s] of Object.entries(SITES)) if (s.hosts.some((h) => host === h || host.endsWith("." + h))) return { id, ...s };
    return null;
  }

  function first(rootEl, selectors) {
    for (const sel of selectors) {
      try { const el = rootEl.querySelector(sel); if (el) return el; } catch { /* geçersiz seçici */ }
    }
    return null;
  }

  function all(rootEl, selectors) {
    for (const sel of selectors) {
      try { const els = rootEl.querySelectorAll(sel); if (els.length) return [...els]; } catch { /* */ }
    }
    return [];
  }

  const api = { SITES, siteFor, first, all };
  root.TT = root.TT || {};
  root.TT.sites = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
