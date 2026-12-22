"""README ve rapor için iki statik grafik üretir (docs/img/)."""
import json
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

HERE = Path(__file__).parent
OUT = HERE.parent / "docs/img"
OUT.mkdir(parents=True, exist_ok=True)
S = json.loads((HERE / "results/summary.json").read_text())
C = json.loads((HERE / "results/cost_model.json").read_text())

BLUE, ORANGE = "#257de0", "#f47230"
INK, MUTED, GRID = "#191919", "#666666", "#e5e5e5"
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 11, "text.color": INK,
                     "axes.labelcolor": MUTED, "xtick.color": MUTED, "ytick.color": INK})

NAMES = {"o200k_base": "OpenAI GPT-4o / GPT-5", "cl100k_base": "OpenAI GPT-4 (eski)",
         "claude_legacy": "Claude (eski, yayımlanmış)", "gemini_gemma": "Gemini / Gemma",
         "claude_opus_5_6": "Claude Opus 5.6", "llama3": "Llama 3", "qwen2_5": "Qwen 2.5", "deepseek_v3": "DeepSeek V3"}

# 1) Token vergisi: TR/EN oranı
CL = json.loads((HERE / "results/langs_claude.json").read_text())["ratios"]["tur"]
rows = [(k, v) for k, v in S["tokenizers"].items() if k != "claude_legacy"]
rows.append(("claude_opus_5_6", {"chat": {"ratio": 0}, "ntrex": {"tr_ratio": CL}}))  # sohbet setinde ölçülmedi
rows.sort(key=lambda kv: kv[1]["ntrex"]["tr_ratio"])
labels = [NAMES[k] for k, _ in rows]
chat = [v["chat"]["ratio"] for _, v in rows]
news = [v["ntrex"]["tr_ratio"] for _, v in rows]
fig, ax = plt.subplots(figsize=(9, 5.2), dpi=160)
y = range(len(rows))
h = 0.36
ax.barh([i + h / 2 + 0.01 for i in y], chat, height=h, color=BLUE, label="Sohbet tarzı metin (36 çift)")
ax.barh([i - h / 2 - 0.01 for i in y], news, height=h, color=ORANGE, label="Haber metni, NTREX (1.997 cümle)")
for i, v in enumerate(chat):
    ax.text(v + 0.02, i + h / 2, f"{v:.2f}×".replace(".", ",") if v else "sohbette ölçülmedi", va="center", fontsize=10, color=INK if v else MUTED)
    ax.text(news[i] + 0.02, i - h / 2, f"{news[i]:.2f}×".replace(".", ","), va="center", fontsize=10, color=INK)
ax.axvline(1.0, color=MUTED, lw=1, ls=(0, (3, 3)))
ax.text(1.0, len(rows) - 0.35, " İngilizce = 1,00", color=MUTED, fontsize=9, va="bottom")
ax.set_yticks(list(y), labels)
ax.set_xlim(0, 2.35)
ax.set_xlabel("Aynı anlam için Türkçe token ÷ İngilizce token")
ax.set_title("Türkçe aynı metin için kaç kat token harcıyor?", loc="left", fontsize=14, fontweight="bold", pad=14)
ax.grid(axis="x", color=GRID, lw=0.8)
ax.set_axisbelow(True)
for s in ("top", "right", "left"):
    ax.spines[s].set_visible(False)
ax.spines["bottom"].set_color(GRID)
ax.tick_params(length=0)
ax.legend(loc="upper center", bbox_to_anchor=(0.45, -0.13), ncol=2, frameon=False, fontsize=9.5)
fig.tight_layout()
fig.savefig(OUT / "token-tax-ratio.png", facecolor="white")

# 2) Hesap: bir sohbette kazanç vs çeviri maliyeti
rr = C["rows"]
models = list(dict.fromkeys(r["llm"] for r in rr))
saved = [next(r["saved_usd"] for r in rr if r["llm"] == m) for m in models]
mt = [("Google Cloud NMT", "Google Cloud NMT"), ("DeepL API Pro", "DeepL API Pro")]
cost = [next(r["translation_usd"] for r in rr if r["mt"] == k) for k, _ in mt]
labels2 = [f"Kazanç · {m}" for m in models] + [f"Maliyet · {n}" for _, n in mt]
vals = saved + cost
cols = [BLUE] * len(saved) + [ORANGE] * len(cost)
fig, ax = plt.subplots(figsize=(9, 4.8), dpi=160)
ax.barh(range(len(vals)), vals, color=cols, height=0.62)
for i, v in enumerate(vals):
    ax.text(v + 0.01, i, f"${v:.3f}", va="center", fontsize=10)
ax.set_yticks(range(len(vals)), labels2)
ax.invert_yaxis()
ax.set_xlim(0, max(vals) * 1.18)
ax.set_xlabel("ABD doları, 10 mesajlık bir sohbet (API fiyatlarıyla)")
fig.text(0.02, 0.965, "Ücretli çeviri, kazandırdığı tokendan pahalı", fontsize=14, fontweight="bold", va="top")
fig.text(0.02, 0.905, "Chrome'un cihaz içi çevirmeni ve DeepL Free kotası: $0. Hesap yalnızca bedava çeviriyle tutuyor.",
         color=MUTED, fontsize=9.5, va="top")
ax.grid(axis="x", color=GRID, lw=0.8)
ax.set_axisbelow(True)
for s in ("top", "right", "left"):
    ax.spines[s].set_visible(False)
ax.spines["bottom"].set_color(GRID)
ax.tick_params(length=0)
fig.tight_layout(rect=(0, 0, 1, 0.86))
fig.savefig(OUT / "cost-vs-saving.png", facecolor="white")
print("docs/img/token-tax-ratio.png, docs/img/cost-vs-saving.png")
