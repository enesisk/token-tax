// Yerel HTTPS sunucusu: chatgpt.com, claude.ai ve api-free.deepl.com'u taklit eder.
// Chrome, --host-resolver-rules ile bu alan adlarını 127.0.0.1'e yönlendirir; yani eklentinin
// gerçek manifest eşleşmeleri ve gerçek DeepL kodu test edilir.
import https from "node:https";
import { build } from "esbuild";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DICT } from "./mock/dict.js";
import { fakeTranslate } from "./mock/fake-mt.js";

const here = path.dirname(fileURLToPath(import.meta.url));

export async function startServer({ key, cert, port = 443 }) {
  const bundle = await build({
    entryPoints: [path.join(here, "mock/app.js")], bundle: true, write: false, format: "iife",
    nodePaths: [path.join(here, "../../node_modules")],
  });
  const appJs = bundle.outputFiles[0].text;
  const log = { deepl: [] };

  const page = (site) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${site}</title>
<style>
  :root { --bg:${site === "claude" ? "#f5f4ef" : "#ffffff"}; --fg:#1f2328; --muted:#6b7280; --bubble:${site === "claude" ? "#e9e6dc" : "#f3f4f6"}; }
  * { box-sizing: border-box; }
  body { margin:0; font: 16px/1.6 ${site === "claude" ? "Georgia, 'Times New Roman', serif" : "system-ui, -apple-system, 'Segoe UI', sans-serif"}; background:var(--bg); color:var(--fg); }
  #app { max-width: 760px; margin: 0 auto; padding: 0 20px 160px; }
  .top { position: sticky; top: 0; background: var(--bg); padding: 14px 0; font: 600 17px system-ui, sans-serif; border-bottom: 1px solid #0001; }
  .top span { font-weight: 400; color: var(--muted); font-size: 13px; margin-left: 6px; }
  .turn { margin: 22px 0; }
  .turn.user { margin-left: auto; max-width: 80%; background: var(--bubble); padding: 10px 16px; border-radius: 18px; font-family: system-ui, sans-serif; }
  .turn.user p { margin: 0; }
  pre { background: #0f172a; color: #e2e8f0; padding: 12px 14px; border-radius: 10px; overflow:auto; font-size: 13.5px; }
  code { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: .9em; }
  :not(pre) > code { background: #0000000f; padding: 1px 5px; border-radius: 5px; }
  blockquote { margin: 0; padding-left: 14px; border-left: 3px solid #d97757; }
  .composer { position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%); width: min(720px, 92vw); display:flex; gap: 8px; align-items:flex-end;
              background: #fff; border: 1px solid #d1d5db; border-radius: 24px; padding: 10px 12px 10px 18px; box-shadow: 0 6px 24px #0000001a; margin:0; }
  #editor { flex: 1; } .ProseMirror { outline: none; min-height: 24px; max-height: 200px; overflow: auto; white-space: pre-wrap; font-family: system-ui, sans-serif; }
  .ProseMirror p { margin: 0; }
  #send, .stop { width: 34px; height: 34px; border-radius: 50%; border: 0; background: #111; color: #fff; font-size: 16px; cursor: pointer; }
  #send:disabled { background: #d1d5db; }
</style></head><body><div id="app"></div><script src="/app.js"></script></body></html>`;

  const server = https.createServer({ key, cert }, (req, res) => {
    const host = (req.headers.host || "").split(":")[0];
    if (host === "api-free.deepl.com" && req.method === "POST" && req.url === "/v2/translate") {
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () => {
        const auth = req.headers.authorization || "";
        if (auth !== "DeepL-Auth-Key e2e-test:fx") { res.writeHead(403); res.end("Forbidden"); return; }
        const j = JSON.parse(body);
        const dir = `${j.source_lang.toLowerCase()}>${j.target_lang.toLowerCase().slice(0, 2)}`;
        log.deepl.push({ dir, text: j.text, tag_handling: j.tag_handling });
        const translations = j.text.map((t) => ({ text: fakeTranslate(DICT, t, dir, "xml"), detected_source_language: j.source_lang }));
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ translations }));
      });
      return;
    }
    if (host === "chatgpt.com" || host === "claude.ai") {
      if (req.url === "/app.js") { res.writeHead(200, { "Content-Type": "text/javascript" }); res.end(appJs); return; }
      if (req.url.startsWith("/favicon")) { res.writeHead(204); res.end(); return; }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(page(host === "claude.ai" ? "claude" : "chatgpt"));
      return;
    }
    res.writeHead(404); res.end();
  });
  await new Promise((r) => server.listen(port, "127.0.0.1", r));
  return { server, log, unknown: () => globalThis.__unknown || [] };
}
