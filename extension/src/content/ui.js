/*
 * Sayfa içi küçük arayüz: durum balonu (pill) ve mesajların altındaki "EN/TR" düğmesi.
 */
(function (root) {
  "use strict";
  let pillEl = null, hideTimer = null;

  function pill(text, kind = "info", anchor = null, ms = 0) {
    if (!pillEl) {
      pillEl = document.createElement("div");
      pillEl.className = "tt-pill";
      pillEl.setAttribute("role", "status");
      pillEl.setAttribute("aria-live", "polite");
      document.documentElement.appendChild(pillEl);
    }
    pillEl.textContent = text;
    pillEl.dataset.kind = kind;
    pillEl.style.display = "block";
    const r = anchor && anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : null;
    if (r && r.width) {
      pillEl.style.left = `${Math.max(8, r.left)}px`;
      pillEl.style.top = `${Math.max(8, r.top - 44)}px`;
      pillEl.style.bottom = "auto";
    } else {
      pillEl.style.left = "50%";
      pillEl.style.top = "auto";
      pillEl.style.bottom = "24px";
    }
    clearTimeout(hideTimer);
    if (ms) hideTimer = setTimeout(() => (pillEl.style.display = "none"), ms);
  }

  /**
   * Orijinal içeriği gizleyip yerine Türkçe görünümü koyar; altına geçiş düğmesi ekler.
   * @returns {HTMLElement} görünüm kapsayıcısı
   */
  function mountView(original, translatedNode, { note = "", kind = "assistant" } = {}) {
    const view = document.createElement("div");
    view.className = `tt-view tt-${kind}`;
    view.setAttribute("lang", "tr");
    view.appendChild(translatedNode);
    const bar = document.createElement("div");
    bar.className = "tt-bar";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tt-toggle";
    btn.textContent = "Orijinali göster (EN)";
    btn.title = "Token Tax: modelin gördüğü İngilizce metin ile Türkçe çeviri arasında geçiş";
    const meta = document.createElement("span");
    meta.className = "tt-meta";
    meta.textContent = note;
    bar.append(btn, meta);

    let showingOriginal = false;
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      showingOriginal = !showingOriginal;
      original.style.display = showingOriginal ? "" : "none";
      translatedNode.style.display = showingOriginal ? "none" : "";
      btn.textContent = showingOriginal ? "Türkçesini göster (TR)" : "Orijinali göster (EN)";
    });

    view.appendChild(bar);
    original.dataset.ttHidden = "1";
    original.style.display = "none";
    original.after(view);
    // Orijinal görünürken düğme yine erişilebilir olsun: bar görünümde kalır
    return { view, setNote: (t) => (meta.textContent = t) };
  }

  function unmountView(original) {
    const next = original.nextElementSibling;
    if (next && next.classList.contains("tt-view")) next.remove();
    original.style.display = "";
    delete original.dataset.ttHidden;
  }

  const api = { pill, mountView, unmountView };
  root.TT = root.TT || {};
  root.TT.ui = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
