// Eklenti dosyaları tarayıcı için yazıldı (globalThis.TT); testte aynı sırayla yüklüyoruz.
const path = require("node:path");
const EXT = path.join(__dirname, "../../extension/src");

function loadCore() {
  delete globalThis.TT;
  for (const f of ["core/lang.js", "core/mask.js", "core/html.js", "core/translate.js", "core/chrome-translator.js"]) {
    const p = path.join(EXT, f);
    delete require.cache[require.resolve(p)];
    require(p);
  }
  return globalThis.TT;
}

function readCorpus() {
  const fs = require("node:fs");
  return fs.readFileSync(path.join(__dirname, "../../bench/data/chat_parallel.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
}

module.exports = { loadCore, readCorpus, EXT };
