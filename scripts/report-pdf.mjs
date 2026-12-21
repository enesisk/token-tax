// docs/01-arastirma-raporu.md -> docs/Token-Tax-Arastirma-Raporu.pdf
import { marked } from "marked";
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
const md = fs.readFileSync("docs/01-arastirma-raporu.md", "utf8");
const body = marked.parse(md);
const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><base href="file://${path.resolve("docs")}/">
<style>
 @page { size: A4; margin: 18mm 16mm; }
 body { font: 11pt/1.5 "DejaVu Sans", system-ui, sans-serif; color: #191919; }
 h1 { font-size: 20pt; margin: 0 0 4pt; } h2 { font-size: 14pt; margin: 18pt 0 6pt; border-bottom: 1px solid #ddd; padding-bottom: 3pt; }
 h3 { font-size: 12pt; margin: 12pt 0 4pt; } p, li { margin: 4pt 0; }
 table { border-collapse: collapse; width: 100%; margin: 8pt 0; font-size: 9.5pt; page-break-inside: avoid; }
 th, td { border-bottom: 1px solid #e3e3e3; padding: 4pt 6pt; text-align: left; vertical-align: top; }
 th { background: #f4f6f8; }
 img { max-width: 100%; page-break-inside: avoid; }
 code { font-family: "DejaVu Sans Mono", monospace; font-size: 9pt; background: #f3f3f3; padding: 0 2pt; }
 hr { border: 0; border-top: 1px solid #ddd; margin: 12pt 0; }
 a { color: #1b64be; word-break: break-all; }
</style></head><body>${body}</body></html>`;
fs.writeFileSync("/tmp/tt-report.html", html);
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-proxy-server"] });
const p = await b.newPage();
await p.goto("file:///tmp/tt-report.html");
await p.pdf({ path: "docs/Token-Tax-Arastirma-Raporu.pdf", format: "A4", printBackground: true,
  displayHeaderFooter: true, headerTemplate: "<span></span>",
  footerTemplate: '<div style="font-size:8pt;width:100%;text-align:center;color:#888">Token Tax · <span class="pageNumber"></span>/<span class="totalPages"></span></div>',
  margin: { top: "16mm", bottom: "16mm", left: "14mm", right: "14mm" } });
await b.close();
console.log("docs/Token-Tax-Arastirma-Raporu.pdf");
