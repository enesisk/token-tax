// docs/site için tarayıcı tokenizer'ı ve dil verisini üretir.
import { build } from "esbuild";
import fs from "node:fs";
await build({
  stdin: { contents: 'import {encode,decode} from "gpt-tokenizer/encoding/o200k_base"; window.o200k={encode,decode};', resolveDir: process.cwd() },
  bundle: true, format: "iife", minify: true, outfile: "docs/site/o200k-play.js",
  banner: { js: "/* gpt-tokenizer (MIT), o200k_base */" },
});
const { rows } = JSON.parse(fs.readFileSync("bench/results/langs.json", "utf8"));
const dn = new Intl.DisplayNames("tr", { type: "language" });
const fix = { mey: "Hassaniye Arapçası", kmr: "Kürtçe (Kurmanci)", "ckb-Arab": "Kürtçe (Sorani)", prs: "Darice", "aze-Latn": "Azerbaycanca", "zho-CN": "Çince (basit)", "zho-TW": "Çince (geleneksel)", "fra-CA": "Fransızca (Kanada)", "spa-MX": "İspanyolca (Meksika)", "por-BR": "Portekizce (Brezilya)" };
const name = (c) => fix[c] || dn.of(c).replace(/ dili( |$)/, "$1").replace(" (Arap)", "");
let claude = null; // bench/measure_claude_langs.mjs çalıştırıldıysa eklenir
try { claude = JSON.parse(fs.readFileSync("bench/results/langs_claude.json", "utf8")); } catch { /* henüz ölçülmedi */ }
const full = claude && rows.every((r) => claude.ratios[r.code]);
fs.writeFileSync("docs/site/langs.js", "// kod, ad, GPT-4 (cl100k), GPT-4o/5 (o200k), Gemma. Kaynak: bench/results/langs.json\nwindow.LANGS=[\n" + rows.map((r) => JSON.stringify([r.code, name(r.code), r.cl100k, r.o200k, r.gemma, ...(full ? [claude.ratios[r.code]] : [])])).join(",\n") + "\n];\n" + (full ? `window.CLAUDE=${JSON.stringify(claude.model)};\n` : ""));
console.log("docs/site hazır");
