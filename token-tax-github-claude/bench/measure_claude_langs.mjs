// Güncel Claude modelinde 124 çevirinin token oranı (Anthropic count_tokens uç noktası).
// Claude tokenizer'ı yayımlanmadığı için yerelde ölçülemiyor; bu betik API anahtarı ister.
//
//   export ANTHROPIC_API_KEY=...      (anahtarı koda ya da repoya yazma)
//   node measure_claude_langs.mjs <NTREX klasörü> [model] [dakikadaki istek]
//
// Yarıda kalırsa aynı komutla kaldığı yerden devam eder. Çıktı: results/langs_claude.json
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const [root, model = "claude-opus-5-6", rpm = "600"] = process.argv.slice(2);
const key = process.env.ANTHROPIC_API_KEY;
const api = process.env.ANTHROPIC_BASE_URL || "https://api.anthropic.com";
if (!root || !key) { console.error("Kullanım: ANTHROPIC_API_KEY=... node measure_claude_langs.mjs <NTREX klasörü> [model] [istek/dk]"); process.exit(1); }

const dir = path.join(root, "NTREX-128");
const out = path.join(here, "results/langs_claude.json");
fs.mkdirSync(path.dirname(out), { recursive: true });
const CHUNK = 500; // satır; 1.997 cümle = dil başına 4 istek
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function count(text, tries = 6) {
  await wait(60000 / Number(rpm));
  const res = await fetch(`${api}/v1/messages/count_tokens`, {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model, messages: [{ role: "user", content: text }] }),
  });
  if (res.ok) return (await res.json()).input_tokens;
  if ((res.status === 429 || res.status >= 500) && tries > 0) {
    await wait((Number(res.headers.get("retry-after")) || 10) * 1000);
    return count(text, tries - 1);
  }
  throw new Error(`${res.status} ${await res.text()}`);
}

let state = { model, tokens: {} };
try { const old = JSON.parse(fs.readFileSync(out, "utf8")); if (old.model === model) state = old; } catch { /* ilk çalıştırma */ }
const save = () => {
  const en = state.tokens["src-eng"];
  state.ratios = en ? Object.fromEntries(Object.entries(state.tokens).filter(([k]) => k !== "src-eng").map(([k, v]) => [k, Math.round((v / en) * 10000) / 10000])) : {};
  state.measured = new Date().toISOString();
  fs.writeFileSync(out, JSON.stringify(state, null, 1));
};

const frame = (await count(".")) - 1; // mesaj çerçevesinin sabit yükü (yaklaşık)
const files = ["newstest2019-src.eng.txt", ...fs.readdirSync(dir).filter((f) => /^newstest2019-ref\.(?!eng).+\.txt$/.test(f)).sort()];
for (const [i, f] of files.entries()) {
  const code = f.startsWith("newstest2019-src") ? "src-eng" : f.match(/ref\.(.+)\.txt$/)[1];
  if (state.tokens[code]) continue;
  const lines = fs.readFileSync(path.join(dir, f), "utf8").replace(/\n$/, "").split("\n");
  let sum = 0;
  for (let k = 0; k < lines.length; k += CHUNK) sum += (await count(lines.slice(k, k + CHUNK).join("\n"))) - frame;
  state.tokens[code] = sum;
  save();
  console.log(`${i + 1}/${files.length}  ${code.padEnd(10)} ${sum}  ${state.ratios[code]?.toFixed(2) ?? "(temel)"}`);
}
console.log("Bitti:", out);
