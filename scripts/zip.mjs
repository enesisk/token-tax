// extension/ klasörünü Chrome Web Store'a yüklenebilir zip yapar: dist/token-tax-<sürüm>.zip
import { execFileSync } from "node:child_process";
import fs from "node:fs";
const { version } = JSON.parse(fs.readFileSync("extension/manifest.json", "utf8"));
fs.mkdirSync("dist", { recursive: true });
const out = `dist/token-tax-${version}.zip`;
fs.rmSync(out, { force: true });
execFileSync("zip", ["-r", "-q", `../${out}`, ".", "-x", "*/package.json", "*.DS_Store"], { cwd: "extension", stdio: "inherit" });
console.log(out);
