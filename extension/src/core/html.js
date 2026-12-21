/*
 * Cevap (HTML) çevirisi için yardımcılar.
 *
 * Modelin İngilizce cevabı sayfada <p>, <li>, <h2> ... bloklarından oluşur. Her bloğu:
 *   blockToMarkup()  -> çeviriye gidecek metne çevirir (kod ve görseller yer tutucu olur)
 *   markupToFragment() -> çeviriyi GÜVENLİ biçimde tekrar DOM'a çevirir
 *
 * Güvenlik: Çeviri servisinden dönen metne asla doğrudan innerHTML ile güvenmeyiz.
 * Sadece beyaz listedeki satır içi etiketler (b, strong, em, a[href=http(s)] ...) yeniden
 * oluşturulur; kalan her şey düz metne iner. Kod parçaları orijinal DOM düğümlerinin
 * kopyasıdır, çeviriden hiç geçmez.
 */
(function (root) {
  "use strict";

  const INLINE = new Set(["B", "STRONG", "I", "EM", "A", "U", "S", "DEL", "SUB", "SUP", "MARK", "SPAN", "SMALL"]);
  const OPAQUE = new Set(["CODE", "KBD", "SAMP", "VAR", "IMG", "SVG", "MATH", "BUTTON", "INPUT", "PRE", "TT-SLOT"]);
  const DROP = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "TEMPLATE", "NOSCRIPT", "TITLE"]);
  const BLOCKS = "p,li,h1,h2,h3,h4,h5,h6,td,th,dt,dd,blockquote,figcaption,summary";

  const { escXml, PLAIN, XML } = root.TT.mask;

  /**
   * @param {Element} el blok eleman
   * @param {'plain'|'xml'} format
   * @returns {{text: string, slots: {kind: string, node: Node, value: string}[]}}
   */
  function blockToMarkup(el, format) {
    const slots = [];
    const ph = (node) => {
      slots.push({ kind: "node", node, value: format === "xml" ? XML(slots.length) : PLAIN(slots.length) });
      return slots[slots.length - 1].value;
    };
    function walk(node) {
      let out = "";
      for (const n of node.childNodes) {
        if (n.nodeType === 3) out += format === "xml" ? escXml(n.nodeValue) : n.nodeValue;
        else if (n.nodeType !== 1) continue;
        else if (n.tagName === "BR") out += format === "xml" ? "<br/>" : "\n";
        else if (OPAQUE.has(n.tagName) || n.classList.contains("katex")) out += ph(n);
        else if (format === "xml" && INLINE.has(n.tagName)) {
          const tag = n.tagName.toLowerCase();
          const href = tag === "a" && /^https?:/i.test(n.getAttribute("href") || "") ? ` href="${escXml(n.getAttribute("href")).replace(/"/g, "&quot;")}"` : "";
          out += `<${tag}${href}>${walk(n)}</${tag}>`;
        } else out += walk(n);
      }
      return out;
    }
    return { text: walk(el), slots };
  }

  /**
   * Çeviriyi DOM parçasına çevirir. Yer tutucusu kaybolan düğümler sona eklenir (bilgi kaybı olmasın).
   * @returns {{fragment: DocumentFragment, ok: boolean}}
   */
  function markupToFragment(doc, translated, slots, format) {
    const frag = doc.createDocumentFragment();
    const used = new Set();
    const slotNode = (i) => { used.add(i); return slots[i] ? slots[i].node.cloneNode(true) : doc.createTextNode(""); };

    if (format === "plain") {
      String(translated).split(/(T\s?T\s?X\s?\d+)/).forEach((part) => {
        const m = part.match(/^T\s?T\s?X\s?(\d+)$/);
        if (m) frag.appendChild(slotNode(+m[1]));
        else if (part) frag.appendChild(doc.createTextNode(part));
      });
    } else {
      const tpl = doc.createElement("template");
      tpl.innerHTML = String(translated)
        .replace(/<x\s+id\s*=\s*"(\d+)"\s*\/?>(?:\s*<\/x>)?/g, '<tt-slot data-i="$1"></tt-slot>')
        .replace(/<br\s*\/?>(?:<\/br>)?/g, "<br>");
      const clean = (src, dst) => {
        for (const n of src.childNodes) {
          if (n.nodeType === 3) dst.appendChild(doc.createTextNode(n.nodeValue));
          else if (n.nodeType !== 1) continue;
          else if (DROP.has(n.tagName)) continue;
          else if (n.tagName === "TT-SLOT") dst.appendChild(slotNode(+n.getAttribute("data-i")));
          else if (n.tagName === "BR") dst.appendChild(doc.createElement("br"));
          else if (INLINE.has(n.tagName)) {
            const e = doc.createElement(n.tagName.toLowerCase());
            if (n.tagName === "A") {
              const href = n.getAttribute("href") || "";
              if (/^https?:/i.test(href)) { e.setAttribute("href", href); e.setAttribute("target", "_blank"); e.setAttribute("rel", "noopener noreferrer"); }
            }
            clean(n, e);
            dst.appendChild(e);
          } else clean(n, dst); // bilinmeyen etiket: içini al, kendisini at
        }
      };
      clean(tpl.content, frag);
    }
    const missing = slots.map((_, i) => i).filter((i) => !used.has(i));
    for (const i of missing) { frag.appendChild(doc.createTextNode(" ")); frag.appendChild(slots[i].node.cloneNode(true)); }
    return { fragment: frag, ok: missing.length === 0 };
  }

  /**
   * Bir kapsayıcıdaki çevrilecek "yaprak" blokları bulur. İçinde başka blok olan bir <li> gibi
   * durumlarda, doğrudan metin parçaları bir <span data-tt-run> içine alınır.
   * Kod blokları (pre) atlanır. Sadece KOPYA üzerinde çağrılmalı (sayfanın kendi DOM'u değişmez).
   */
  function collectBlocks(container) {
    const doc = container.ownerDocument;
    const out = [];
    const isInsidePre = (el) => !!el.closest("pre");
    const all = [container, ...container.querySelectorAll(BLOCKS)];
    for (const el of all) {
      if (el !== container && isInsidePre(el)) continue;
      if (el.tagName === "PRE") continue;
      const isBlock = el === container ? false : el.matches(BLOCKS);
      const hasBlockChild = !!el.querySelector(BLOCKS + ",pre,ul,ol,table,div");
      if (isBlock && !hasBlockChild) { if (el.textContent.trim()) out.push(el); continue; }
      // Karışık içerik: doğrudan metin/satır içi düğümleri grupla
      let run = null;
      for (const n of [...el.childNodes]) {
        const inline = n.nodeType === 3 || (n.nodeType === 1 && !n.matches(BLOCKS + ",pre,ul,ol,table,div,hr"));
        if (inline) {
          if (!run) { run = doc.createElement("span"); run.setAttribute("data-tt-run", ""); el.insertBefore(run, n); }
          run.appendChild(n);
        } else run = null;
      }
      el.querySelectorAll(":scope > span[data-tt-run]").forEach((r) => { if (r.textContent.trim()) out.push(r); });
    }
    return out;
  }

  const api = { blockToMarkup, markupToFragment, collectBlocks, BLOCKS };
  root.TT = root.TT || {};
  root.TT.html = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
