/*
 * Token Tax — sayfa içi ana akış.
 *
 *  GİDEN:  Enter / Gönder  ->  Türkçe mi?  ->  maskele + çevir (TR→EN)  ->  kutuya İngilizceyi yaz  ->  gönder
 *  GELEN:  modelin İngilizce cevabı akışı bitince  ->  bloklar halinde çevir (EN→TR)  ->  Türkçesini göster
 *  KULLANICI BALONU: gönderdiğimiz İngilizce metin sayfada görünce yerine kullanıcının Türkçe orijinalini göster
 *
 * Kısayollar:  Alt+Enter = çevirmeden gönder,  Alt+T = sadece çevir (göndermeden kutuya yaz)
 */
(() => {
  "use strict";
  const TT = globalThis.TT;
  if (!TT || window.__ttMain) return;
  window.__ttMain = true;

  const site = TT.sites.siteFor(location.hostname);
  if (!site) return;

  const DEFAULTS = {
    enabled: true, sites: { chatgpt: true, claude: true }, provider: "chrome", sourceLang: "tr",
    translateResponses: true, reviewBeforeSend: false, askEnglishReply: false, glossary: "",
  };
  const REPLY_HINT = "(Reply in English.)"; // isteğe bağlı; ~5 token ekler, kısa mesajlarda kazancı yiyebilir
  // Sayım o200k ile yapılır. Claude'un güncel tokenizer'ı yayımlanmadığı için orada sonuç yalnızca tahmindir.
  const EST = site.id === "claude" ? "~" : "";
  const EST_NOTE = site.id === "claude" ? ", GPT tokenizer'ıyla tahmini" : "";
  let settings = { ...DEFAULTS };
  const active = () => settings.enabled && (settings.sites || {})[site.id] !== false;

  chrome.storage.local.get(["settings", "sent"]).then((v) => {
    settings = { ...DEFAULTS, ...(v.settings || {}) };
    loadSent(v.sent);
    scan();
  });
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area !== "local") return;
    if (ch.settings) settings = { ...DEFAULTS, ...(ch.settings.newValue || {}) };
    if (ch.sent) loadSent(ch.sent.newValue);
  });

  // ---------- arka planla konuşma ----------
  function bg(msg) {
    return new Promise((resolve, reject) => {
      try {
        chrome.runtime.sendMessage(msg, (r) => {
          if (chrome.runtime.lastError) return reject(new Error(chrome.runtime.lastError.message));
          if (r && r.error) return reject(new Error(r.error));
          resolve(r);
        });
      } catch (e) {
        reject(new Error("Eklenti yeniden yüklendi; sayfayı yenileyin."));
      }
    });
  }

  const translator = TT.translate.createTranslator({
    provider: () => settings.provider,
    chrome: (texts, from, to) => TT.chromeTranslator.translate(texts, from, to),
    remote: (provider, texts, from, to) => bg({ type: "tt:translate", provider, texts, from, to }).then((r) => r.result),
  });
  TT.chromeTranslator.onProgress((p) => TT.ui.pill(`Çeviri modeli indiriliyor… %${Math.round(p * 100)} (sadece ilk seferde)`, "busy"));

  // ---------- gönderilen mesaj hafızası (EN -> TR) ----------
  const norm = (s) => String(s || "").replace(/\s+/g, " ").trim();
  function hash(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }
  let sent = { order: [], map: {} };
  function loadSent(v) { sent = v && v.map ? v : { order: [], map: {} }; }
  async function rememberSent(en, tr) {
    const k = hash(norm(en));
    if (!sent.map[k]) sent.order.push(k);
    sent.map[k] = tr;
    while (sent.order.length > 400) delete sent.map[sent.order.shift()];
    await chrome.storage.local.set({ sent });
  }
  function lookupSent(text) {
    const n = norm(text);
    return sent.map[hash(n)] || sent.map[hash(norm(n.replace(REPLY_HINT, "")))] || null;
  }

  // ---------- GİDEN ----------
  let busy = false, bypass = false;

  window.addEventListener("keydown", onKey, true);
  window.addEventListener("click", onClick, true);

  // Eklenti güncellenince/kaldırılınca bu sekmedeki eski kod "yetim" kalır: chrome.* API'leri
  // gider. O durumda hiçbir şeye karışma, mesaj normal gitsin; bir kez "sayfayı yenile" de.
  let retired = false;
  function alive() {
    try { return !!(chrome.runtime && chrome.runtime.id); } catch { return false; }
  }
  function retireIfOrphaned() {
    if (retired) return true;
    if (alive()) return false;
    retired = true;
    window.removeEventListener("keydown", onKey, true);
    window.removeEventListener("click", onClick, true);
    TT.ui.pill("Token Tax güncellendi. Çeviri için sayfayı yenile (F5). Bu mesaj çevrilmeden gidecek.", "error", null, 9000);
    return true;
  }

  function composerFromEvent(target) {
    const c = TT.composer.findComposer(site, target);
    return c && (c === target || c.contains(target)) ? c : null;
  }

  function onKey(e) {
    if (retireIfOrphaned() || !active() || bypass) return;
    if (e.altKey && (e.key === "t" || e.key === "T" || e.code === "KeyT")) {
      const c = composerFromEvent(e.target);
      if (!c) return;
      e.preventDefault(); e.stopImmediatePropagation();
      outgoing(c, TT.composer.getText(c), { send: false });
      return;
    }
    if (e.key !== "Enter" || e.shiftKey || e.isComposing || e.keyCode === 229) return;
    const c = composerFromEvent(e.target);
    if (!c) return;
    if (e.altKey) { // çevirmeden gönder
      e.preventDefault(); e.stopImmediatePropagation();
      bypass = true;
      TT.composer.submit(site, c).finally(() => setTimeout(() => (bypass = false), 300));
      return;
    }
    maybeIntercept(e, c);
  }

  function onClick(e) {
    if (retireIfOrphaned() || !active() || bypass || !e.target.closest) return;
    const btn = e.target.closest(site.send.join(","));
    if (!btn) return;
    const c = TT.composer.findComposer(site, btn);
    if (c) maybeIntercept(e, c);
  }

  function maybeIntercept(e, c) {
    if (busy) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    const text = TT.composer.getText(c);
    if (!text.trim()) return;
    if (TT.lang.detect(text).lang !== settings.sourceLang) return; // zaten İngilizce: dokunma
    e.preventDefault();
    e.stopImmediatePropagation();
    outgoing(c, text, { send: !settings.reviewBeforeSend });
  }

  async function outgoing(c, text, { send }) {
    if (busy || !text.trim()) return;
    busy = true;
    TT.ui.pill("Çevriliyor… (TR → EN)", "busy", c);
    try {
      const r = await translator.text(text, settings.sourceLang, "en", settings.glossary);
      let en = r.text;
      if (settings.askEnglishReply && !en.includes(REPLY_HINT)) en += `\n\n${REPLY_HINT}`;
      await rememberSent(en, text);
      TT.composer.setText(c, en);

      const counts = await bg({ type: "tt:count", texts: [text, en] }).then((x) => x.counts).catch(() => null);
      const note = counts ? `${EST}${counts[0]} → ${counts[1]} token (${pct(counts[0], counts[1])}${EST_NOTE})` : "";
      if (counts) bg({ type: "tt:stats", delta: { prompts: 1, promptTokensNative: counts[0], promptTokensSent: counts[1], fallbacks: r.fallback ? 1 : 0 } }).catch(() => {});

      if (!send) {
        TT.ui.pill(`İngilizcesi hazır. Kontrol et, Enter ile gönder. ${note}`, "ok", c, 6000);
        return;
      }
      bypass = true;
      await TT.composer.submit(site, c);
      TT.ui.pill(`Gönderildi ✓ ${note}${r.fallback ? " · güvenli mod" : ""}`, "ok", null, 3500);
    } catch (err) {
      TT.ui.pill(`Çeviri yapılamadı: ${err.message}  ·  Alt+Enter: çevirmeden gönder`, "error", c, 9000);
    } finally {
      busy = false;
      setTimeout(() => (bypass = false), 400);
    }
  }

  // a: Türkçe olsaydı, b: gerçekte giden. Negatifse (+) gösterilir; dürüst sayım.
  const pct = (a, b) => {
    if (!(a > 0)) return "";
    const d = Math.round((1 - b / a) * 100);
    return d >= 0 ? `−%${d}` : `+%${-d}`;
  };

  // ---------- GELEN ----------
  const state = new WeakMap(); // el -> {status, src, at}
  const STABLE_MS = 1200;

  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  setInterval(scan, 1000);
  let timer = null;
  function schedule() { if (!timer) timer = setTimeout(() => { timer = null; scan(); }, 350); }

  function outermost(list) {
    const set = new Set(list);
    return list.filter((el) => {
      if (el.closest(".tt-view")) return false;
      for (let p = el.parentElement; p; p = p.parentElement) if (set.has(p)) return false;
      return true;
    });
  }

  // Bizim eklediğimiz çeviri görünümü orijinalin sınıflarını (stil için) taşır; seçicilerde onu atla.
  function contentOf(el, selectors) {
    for (const sel of selectors) {
      try {
        const hit = [...el.querySelectorAll(sel)].find((n) => !n.closest(".tt-view"));
        if (hit) return hit;
      } catch { /* */ }
    }
    return el;
  }

  function scan() {
    if (retired || !alive() || !active()) return;
    for (const el of outermost(TT.sites.all(document, site.user))) handleUser(el);
    if (settings.translateResponses) {
      for (const el of outermost(TT.sites.all(document, site.assistant))) {
        // Bir cevap birden çok metin bloğundan oluşabilir (araç kullanımı, arama, harita arasında).
        // Her bloğu ayrı ayrı çevir.
        for (const content of contentsOf(el, site.assistantContent)) handleAssistant(el, content);
      }
    }
  }

  function contentsOf(el, selectors) {
    for (const sel of selectors) {
      try {
        const hits = [...el.querySelectorAll(sel)].filter((n) => !n.closest(".tt-view") && !n.classList.contains("tt-translated"));
        if (hits.length) return outermost(hits);
      } catch { /* */ }
    }
    return [el];
  }

  function handleUser(el) {
    const content = contentOf(el, site.userContent);
    if (content.dataset.ttHidden) return;
    const text = content.innerText || content.textContent || "";
    if (!text.trim() || el.dataset.ttUserSeen === hash(norm(text))) return;
    el.dataset.ttUserSeen = hash(norm(text));
    const tr = lookupSent(text);
    if (!tr) return;
    const node = document.createElement("div");
    node.className = "tt-user-text";
    node.textContent = tr;
    TT.ui.mountView(content, node, { note: "Token Tax: modele İngilizcesi gitti", kind: "user" });
  }

  function isStreaming(el) {
    for (const sel of site.streaming) {
      try {
        if (el.closest(sel) || el.querySelector(sel)) return true;
      } catch { /* */ }
    }
    // "Durdur" düğmesi görünüyorsa en son cevap hâlâ yazılıyordur
    const last = TT.sites.all(document, site.assistant).pop();
    if (last === el) for (const sel of site.streaming) { try { if (document.querySelector(sel) && sel.startsWith("button")) return true; } catch { /* */ } }
    return false;
  }

  function handleAssistant(el, content) {
    const src = content.textContent || "";
    const st = state.get(content);
    const now = Date.now();

    if (st && st.status === "working") return;
    if (st && (st.status === "done" || st.status === "skip") && st.src === src) return;
    if (st && st.status === "done" && st.src !== src) TT.ui.unmountView(content); // yeniden üretildi
    if (!src.trim() || isStreaming(el)) { state.set(content, { status: "wait", src, at: now }); return; }
    if (!st || st.src !== src || st.status !== "wait") { state.set(content, { status: "wait", src, at: now }); return; }
    if (now - st.at < STABLE_MS) return;

    if (TT.lang.detect(src).lang !== "en") { state.set(content, { status: "skip", src }); return; }
    translateAssistant(el, content, src);
  }

  async function translateAssistant(el, content, src) {
    state.set(content, { status: "working", src });
    try {
      const clone = content.cloneNode(true);
      clone.removeAttribute("id");
      clone.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
      clone.style.display = "";
      const blocks = TT.html.collectBlocks(clone);
      const fmt = translator.format();
      const items = blocks.map((b) => TT.html.blockToMarkup(b, fmt));
      const out = await translator.blocks(items.map((i) => i.text), "en", settings.sourceLang);
      blocks.forEach((b, k) => b.replaceChildren(TT.html.markupToFragment(document, out[k], items[k].slots, fmt).fragment));
      clone.classList.add("tt-translated");

      if ((content.textContent || "") !== src) { state.delete(content); return; } // bu arada değişti, sonra tekrar
      const { setNote } = TT.ui.mountView(content, clone, { note: "Token Tax · çeviri", kind: "assistant" });
      state.set(content, { status: "done", src });

      const trText = clone.textContent || "";
      const counts = await bg({ type: "tt:count", texts: [src, trText] }).then((x) => x.counts).catch(() => null);
      if (counts) {
        setNote(`Model İngilizce yazdı: ${EST}${counts[0]} token · Türkçe çevirisi ${EST}${counts[1]} token (${pct(counts[1], counts[0])}${EST_NOTE})`);
        bg({ type: "tt:stats", delta: { responses: 1, replyTokensEn: counts[0], replyTokensNative: counts[1] } }).catch(() => {});
      }
    } catch (err) {
      state.set(content, { status: "skip", src });
      TT.ui.pill(`Cevap çevrilemedi: ${err.message}`, "error", null, 7000);
    }
  }
})();
