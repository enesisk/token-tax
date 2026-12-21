// Güncel Claude modellerinin TR/EN token oranını Anthropic'in resmi sayım uç noktasıyla ölçer.
// (Güncel Claude tokenizer'ı yerel olarak yayımlanmadı; measure.mjs'teki "claude_legacy" eski sürümdür.)
//
// Kullanım:  ANTHROPIC_API_KEY=sk-ant-... node bench/count_claude.mjs [model]
// Ücret: count_tokens çağrıları ücretsizdir (hız sınırı vardır). Anahtarını koda yazma, ortam değişkeni kullan.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const key = process.env.ANTHROPIC_API_KEY;
const model = process.argv[2] || "claude-sonnet-5-5";
if (!key) {
  console.error("ANTHROPIC_API_KEY ortam değişkeni gerekli.");
  process.exit(1);
}

async function count(text) {
  const res = await fetch("https://api.anthropic.com/v1/messages/count_tokens", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model, messages: [{ role: "user", content: text }] }),
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return (await res.json()).input_tokens;
}

const items = fs.readFileSync(path.join(here, "data/chat_parallel.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
const base = await count("."); // mesaj çerçevesinin sabit ek yükü (yaklaşık)
let tr = 0, en = 0;
for (const it of items) {
  const a = (await count(it.tr)) - base + 1;
  const b = (await count(it.en)) - base + 1;
  tr += a; en += b;
  process.stdout.write(`${it.id}: TR ${a}  EN ${b}  oran ${(a / b).toFixed(2)}\n`);
  await new Promise((r) => setTimeout(r, 250));
}
const out = { model, tr_tokens: tr, en_tokens: en, ratio: +(tr / en).toFixed(3), measured: new Date().toISOString() };
console.log("\n", out);
fs.mkdirSync(path.join(here, "results"), { recursive: true });
fs.writeFileSync(path.join(here, `results/claude_${model}.json`), JSON.stringify(out, null, 2));
