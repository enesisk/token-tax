// Token Tax benchmark: aynı metnin Türkçe ve İngilizce hâlini farklı tokenizer'lardan geçirir.
// Çalıştırma:  cd bench && npm install && node measure.mjs
// Çıktı: results/summary.json, results/per_item.csv, results/ntrex_langs.csv

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { encode as o200k } from "gpt-tokenizer/encoding/o200k_base";
import { encode as cl100k } from "gpt-tokenizer/encoding/cl100k_base";
import { getTokenizer as claudeTok } from "@anthropic-ai/tokenizer";
import llama3 from "llama3-tokenizer-js";
import { fromPreTrained as gemmaTok } from "@lenml/tokenizer-gemini";
import { fromPreTrained as qwenTok } from "@lenml/tokenizer-qwen2_5";
import { fromPreTrained as dsTok } from "@lenml/tokenizer-deepseek_v3";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, "results");
fs.mkdirSync(out, { recursive: true });

const gemma = gemmaTok(), qwen = qwenTok(), ds = dsTok();
const claude = claudeTok(); // tek sefer yükle (countTokens her çağrıda yeniden yüklüyor, çok yavaş)
const claudeLegacy = (s) => claude.encode(s.normalize("NFKC"), "all").length;
const hf = (t) => (s) => t.encode(s, { add_special_tokens: false }).length;

// name, used by, count function
export const TOKENIZERS = [
  ["o200k_base", "GPT-4o, GPT-4.1, GPT-5, o-serisi (OpenAI güncel)", (s) => o200k(s).length],
  ["cl100k_base", "GPT-4, GPT-3.5 (OpenAI eski)", (s) => cl100k(s).length],
  ["claude_legacy", "Claude 2 dönemi (Anthropic'in yayımladığı tek yerel tokenizer)", claudeLegacy],
  ["gemini_gemma", "Gemini/Gemma ailesi (256k sözlük)", hf(gemma)],
  ["llama3", "Llama 3", (s) => llama3.encode(s, { bos: false, eos: false }).length],
  ["qwen2_5", "Qwen 2.5", hf(qwen)],
  ["deepseek_v3", "DeepSeek V3/R1", hf(ds)],
];

const sum = (a) => a.reduce((x, y) => x + y, 0);
const median = (a) => { const b = [...a].sort((x, y) => x - y); const m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
const r2 = (x) => Math.round(x * 100) / 100;

// 1) Sohbet tarzı paralel set (projeye özel yazıldı)
const chat = fs.readFileSync(path.join(here, "data/chat_parallel.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
// 2) NTREX-128 haber çevirisi (Microsoft, CC BY-SA 4.0): 1997 cümle, İngilizce kaynak + profesyonel çeviriler
const nt = (f) => fs.readFileSync(path.join(here, "data/ntrex", f), "utf8").split("\n").filter((l, i, a) => i < a.length - (a.at(-1) === "" ? 1 : 0));
const ntrex = { en: nt("newstest2019-src.eng.txt"), tr: nt("newstest2019-ref.tur.txt"), it: nt("newstest2019-ref.ita.txt"), es: nt("newstest2019-ref.spa.txt") };

const summary = { generated: new Date().toISOString(), tokenizers: {}, chat_by_category: {}, ntrex: {} };
const perItem = [["id", "cat", "tokenizer", "tr_chars", "en_chars", "tr_tokens", "en_tokens", "ratio"]];

for (const [name, usedBy, count] of TOKENIZERS) {
  const tr = chat.map((c) => count(c.tr)), en = chat.map((c) => count(c.en));
  chat.forEach((c, i) => perItem.push([c.id, c.cat, name, c.tr.length, c.en.length, tr[i], en[i], r2(tr[i] / en[i])]));
  const trChars = sum(chat.map((c) => c.tr.length));
  const ntTr = sum(ntrex.tr.map(count)), ntEn = sum(ntrex.en.map(count));
  const ntIt = sum(ntrex.it.map(count)), ntEs = sum(ntrex.es.map(count));
  summary.tokenizers[name] = {
    used_by: usedBy,
    chat: {
      tr_tokens: sum(tr), en_tokens: sum(en), ratio: r2(sum(tr) / sum(en)),
      median_item_ratio: r2(median(tr.map((t, i) => t / en[i]))),
      tr_chars_per_token: r2(trChars / sum(tr)),
      en_chars_per_token: r2(sum(chat.map((c) => c.en.length)) / sum(en)),
    },
    ntrex: {
      en_tokens: ntEn, tr_ratio: r2(ntTr / ntEn), it_ratio: r2(ntIt / ntEn), es_ratio: r2(ntEs / ntEn),
      tr_chars_per_token: r2(sum(ntrex.tr.map((s) => s.length)) / ntTr),
    },
  };
  for (const cat of [...new Set(chat.map((c) => c.cat))]) {
    const idx = chat.map((c, i) => (c.cat === cat ? i : -1)).filter((i) => i >= 0);
    (summary.chat_by_category[cat] ??= {})[name] = r2(sum(idx.map((i) => tr[i])) / sum(idx.map((i) => en[i])));
  }
}
summary.ntrex = { sentences: ntrex.en.length, source: "MicrosoftTranslator/NTREX (newstest2019, CC BY-SA 4.0)" };
summary.chat = { items: chat.length, source: "data/chat_parallel.jsonl (bu proje için yazıldı)" };

fs.writeFileSync(path.join(out, "summary.json"), JSON.stringify(summary, null, 2));
fs.writeFileSync(path.join(out, "per_item.csv"), perItem.map((r) => r.join(",")).join("\n") + "\n");

// Konsol tablosu
console.log("\nTR/EN token oranı (1.00 = eşit; 1.50 = Türkçe %50 fazla token)\n");
console.log("tokenizer        sohbet  medyan  haber(TR)  haber(IT)  haber(ES)  TR karakter/token");
for (const [n, v] of Object.entries(summary.tokenizers))
  console.log(n.padEnd(16), String(v.chat.ratio).padStart(6), String(v.chat.median_item_ratio).padStart(7), String(v.ntrex.tr_ratio).padStart(10), String(v.ntrex.it_ratio).padStart(10), String(v.ntrex.es_ratio).padStart(10), String(v.chat.tr_chars_per_token).padStart(18));
console.log("\nKategori bazında (sohbet seti):");
console.table(summary.chat_by_category);
