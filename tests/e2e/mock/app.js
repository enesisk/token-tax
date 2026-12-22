// Sahte ChatGPT / Claude sayfası: gerçek ProseMirror editörü + akışlı (streaming) cevap.
// Gerçek sitelerin eklentinin kullandığı yapısını taklit eder (seçiciler extension/src/content/sites.js ile aynı).
import { EditorState } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import { schema } from "prosemirror-schema-basic";
import { keymap } from "prosemirror-keymap";
import { baseKeymap, splitBlock } from "prosemirror-commands";
import { SCENARIOS } from "./scenarios.js";
import { DICT } from "./dict.js";
import { fakeTranslate } from "./fake-mt.js";

const SITE = location.hostname.includes("claude") ? "claude" : "chatgpt";
window.__submitted = [];
document.title = SITE === "claude" ? "Claude (sahte)" : "ChatGPT (sahte)";
document.body.className = SITE;

// Chrome yerleşik çevirmenini taklit et (sayfa dünyasında; eklentinin köprüsü bunu kullanır)
if (new URLSearchParams(location.search).has("fakeTranslator")) {
  window.Translator = {
    availability: async () => "available",
    create: async ({ sourceLanguage, targetLanguage }) => ({
      translate: async (s) => fakeTranslate(DICT, s, `${sourceLanguage}>${targetLanguage}`, "plain"),
    }),
  };
}

const app = document.getElementById("app");
app.innerHTML = SITE === "chatgpt"
  ? `<header class="top">ChatGPT <span>sahte test sayfası</span></header>
     <div id="thread"></div>
     <form id="composer" class="composer"><div id="editor"></div>
       <button id="send" data-testid="send-button" type="button" aria-label="Send prompt" disabled>↑</button></form>`
  : `<header class="top">Claude <span>sahte test sayfası</span></header>
     <div id="thread"></div>
     <fieldset class="composer"><div id="editor"></div>
       <button id="send" type="button" aria-label="Send message" disabled>↑</button></fieldset>`;

const thread = document.getElementById("thread");
const send = document.getElementById("send");

const docText = (state) => state.doc.textBetween(0, state.doc.content.size, "\n");
function submit(state, dispatch) {
  const text = docText(state).trim();
  if (!text || streaming) return true;
  window.__submitted.push(text);
  window.__busy = true; // cevap bitene kadar
  addUser(text);
  dispatch(state.tr.delete(0, state.doc.content.size));
  setTimeout(reply, 300);
  return true;
}

const view = new EditorView(document.getElementById("editor"), {
  state: EditorState.create({
    schema,
    plugins: [keymap({ Enter: (s, d) => submit(s, d), "Shift-Enter": splitBlock }), keymap(baseKeymap)],
  }),
  attributes: SITE === "chatgpt" ? { id: "prompt-textarea", "aria-label": "Message" } : { "aria-label": "Write your prompt" },
  dispatchTransaction(tr) {
    view.updateState(view.state.apply(tr));
    send.disabled = !docText(view.state).trim();
  },
});
send.addEventListener("click", () => submit(view.state, view.dispatch));
window.__view = view;

function addUser(text) {
  const el = document.createElement("div");
  if (SITE === "chatgpt") {
    el.setAttribute("data-message-author-role", "user");
    el.className = "turn user";
    const c = document.createElement("div");
    c.className = "whitespace-pre-wrap";
    c.textContent = text;
    el.appendChild(c);
  } else {
    el.setAttribute("data-testid", "user-message");
    el.className = "turn user";
    for (const line of text.split("\n")) { const p = document.createElement("p"); p.textContent = line; el.appendChild(p); }
  }
  thread.appendChild(el);
}

let streaming = false;
function reply() {
  const parts = SCENARIOS[SITE].reply;
  const wrap = document.createElement("div");
  let content;
  if (SITE === "chatgpt") {
    wrap.setAttribute("data-message-author-role", "assistant");
    wrap.className = "turn assistant";
    content = document.createElement("div");
    content.className = "markdown prose";
    wrap.appendChild(content);
  } else {
    wrap.setAttribute("data-is-streaming", "true");
    wrap.className = "turn assistant";
    const r = document.createElement("div");
    r.className = "font-claude-response";
    if (SCENARIOS[SITE].preamble) {
      const pre = document.createElement("div");
      pre.className = "standard-markdown";
      pre.innerHTML = SCENARIOS[SITE].preamble;
      const tool = document.createElement("div");
      tool.className = "tool-use";
      tool.textContent = "Searched the web ›";
      r.append(pre, tool);
    }
    content = document.createElement("div");
    content.className = "standard-markdown";
    r.appendChild(content);
    wrap.appendChild(r);
  }
  thread.appendChild(wrap);
  streaming = true;
  const stop = document.createElement("button");
  stop.type = "button";
  stop.setAttribute(SITE === "chatgpt" ? "data-testid" : "aria-label", SITE === "chatgpt" ? "stop-button" : "Stop response");
  stop.textContent = "■";
  stop.className = "stop";
  send.after(stop);
  send.hidden = true;

  // Akış: her adımda React gibi içeriği yeniden çiz
  const full = parts.join("");
  let i = 0;
  const timer = setInterval(() => {
    i = Math.min(full.length, i + 40);
    let partial = full.slice(0, i);
    partial = partial.replace(/<[^>]*$/, ""); // yarım etiket bırakma
    content.innerHTML = partial;
    if (i >= full.length) {
      clearInterval(timer);
      streaming = false;
      stop.remove();
      send.hidden = false;
      if (SITE === "claude") wrap.setAttribute("data-is-streaming", "false");
      window.__busy = false;
    }
  }, 60);
}
