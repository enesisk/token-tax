// Token vergisi, 128 dil: NTREX-128'deki her dilin İngilizce kaynağa göre token oranı.
// Çalıştırma:  git clone --depth 1 https://github.com/MicrosoftTranslator/NTREX.git
//              node measure_langs.mjs <NTREX klasörü>
// Çıktı: results/langs.json, results/langs.csv, results/ascii_turkish.json
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { encode as o200k } from "gpt-tokenizer/encoding/o200k_base";
import { encode as cl100k } from "gpt-tokenizer/encoding/cl100k_base";
import { fromPreTrained as gemmaTok } from "@lenml/tokenizer-gemini";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = process.argv[2];
if (!root) { console.error("Kullanım: node measure_langs.mjs <NTREX klasörü>"); process.exit(1); }
const dir = path.join(root, "NTREX-128");
const gemma = gemmaTok();
const TOK = {
  cl100k: (s) => cl100k(s).length,
  o200k: (s) => o200k(s).length,
  gemma: (s) => gemma.encode(s, { add_special_tokens: false }).length,
};
const lines = (f) => fs.readFileSync(f, "utf8").replace(/\n$/, "").split("\n");
const total = (ls, fn) => ls.reduce((a, l) => a + fn(l), 0);
const r3 = (x) => Math.round(x * 10000) / 10000;

const names = Object.fromEntries(lines(path.join(root, "LANGUAGES.tsv")).map((l) => l.trim().split(/\t+|\s{2,}|(?<=^\S+)\s/).map((x) => x.trim())).map(([c, ...n]) => [c, n.join(" ")]));
const en = lines(path.join(dir, "newstest2019-src.eng.txt"));
const base = Object.fromEntries(Object.entries(TOK).map(([k, fn]) => [k, total(en, fn)]));

const rows = [];
for (const f of fs.readdirSync(dir).sort()) {
  const m = f.match(/^newstest2019-ref\.(.+)\.txt$/);
  if (!m || m[1].startsWith("eng")) continue;
  const ls = lines(path.join(dir, f));
  if (ls.length !== en.length) console.warn("satır sayısı farklı:", f, ls.length, en.length);
  const row = { code: m[1], name: names[m[1]] || m[1], sentences: ls.length };
  for (const [k, fn] of Object.entries(TOK)) row[k] = r3(total(ls, fn) / base[k]);
  rows.push(row);
}
rows.sort((a, b) => b.o200k - a.o200k);
const out = path.join(here, "results");
fs.writeFileSync(path.join(out, "langs.json"), JSON.stringify({ source: "NTREX-128 (CC BY-SA 4.0)", english_tokens: base, rows }, null, 1));
fs.writeFileSync(path.join(out, "langs.csv"), "code,name,cl100k,o200k,gemma\n" + rows.map((r) => [r.code, `"${r.name}"`, r.cl100k, r.o200k, r.gemma].join(",")).join("\n") + "\n");

// Türkçe karaktersiz yazım ("icin", "tesekkurler") token'ı artırıyor mu?
const ascii = (s) => s.replace(/[çğıöşüÇĞİÖŞÜâîû]/g, (c) => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", Ç: "C", Ğ: "G", İ: "I", Ö: "O", Ş: "S", Ü: "U", â: "a", î: "i", û: "u" })[c]);
const chat = lines(path.join(here, "data/chat_parallel.jsonl")).filter(Boolean).map(JSON.parse);
const sets = { sohbet: [chat.map((c) => c.tr), chat.map((c) => c.en)], haber: [lines(path.join(dir, "newstest2019-ref.tur.txt")), en] };
const res = {};
for (const [k, [tr, e]] of Object.entries(sets)) for (const [t, fn] of Object.entries(TOK)) {
  const a = total(tr, fn), b = total(tr.map(ascii), fn), c = total(e, fn);
  (res[k] ??= {})[t] = { duzgun: r3(a / c), karaktersiz: r3(b / c), artis: r3(b / a) };
}
fs.writeFileSync(path.join(out, "ascii_turkish.json"), JSON.stringify(res, null, 1));
console.log(JSON.stringify(res));
for (const r of rows) console.log(r.code.padEnd(10), r.name.padEnd(30), r.cl100k, r.o200k, r.gemma);
