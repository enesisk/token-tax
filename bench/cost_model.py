"""Token Tax maliyet modeli.

Soru: Türkçe yazmak yerine metni klasik bir çeviri API'siyle İngilizceye çevirip
modele öyle göndermek, kazanılan token parasından ucuz mu?

Çalıştırma:  python3 bench/cost_model.py   (results/summary.json'u okur)
Çıktı:       results/cost_model.json + ekrana tablo

Tüm fiyatlar Aralık 2026'da kaynaklardan alındı (bkz. docs/01-arastirma-raporu.md).
Fiyatlar değişir; aşağıdaki sabitleri güncelleyip yeniden çalıştırın.
"""
import json
from pathlib import Path

HERE = Path(__file__).parent
summary = json.loads((HERE / "results/summary.json").read_text())
tok = summary["tokenizers"]["o200k_base"]["chat"]  # GPT-4o/GPT-5 ailesi

RATIO = tok["ratio"]                 # TR token / EN token (ör. 1.32)
TR_CPT = tok["tr_chars_per_token"]   # Türkçe karakter/token
EN_CPT = tok["en_chars_per_token"]   # İngilizce karakter/token

# --- Varsayılan sohbet profili (değiştirilebilir) ---
PROMPT_TR_CHARS = 400      # kullanıcının bir mesajı (~60 kelime)
REPLY_EN_CHARS = 2500      # modelin bir cevabı (~400 kelime)
TURNS = 10                 # bir sohbetteki mesaj sayısı
CACHE_HIT_SHARE = 0.0      # geçmişin önbellekten okunan payı (0 = en iyimser senaryo, tasarruf en yüksek)

# --- LLM API fiyatları, $/1M token (girdi, çıktı) ---
LLMS = {
    "GPT-5 mini": (0.25, 2.00),
    "GPT-5.2": (1.75, 14.00),
    "GPT-5.4": (2.50, 15.00),
    "Claude Sonnet (standart)": (3.00, 15.00),
    "Claude Opus 4.7": (5.00, 25.00),
}

# --- Çeviri fiyatları, $/1M karakter (ücretsiz aylık kota karakter) ---
MT = {
    "Chrome yerleşik Translator (cihaz içi)": (0.0, float("inf")),
    "DeepL API Free": (0.0, 500_000),
    "Google Cloud NMT": (20.0, 500_000),
    "DeepL API Pro": (25.0, 0),
    "Google Translation LLM": (20.0, 0),   # $10 girdi + $10 çıktı
}


def conversation():
    """Bir sohbette kazanılan token ve çevrilen karakter sayısı."""
    p_en = PROMPT_TR_CHARS / TR_CPT / RATIO      # prompt'un İngilizce token karşılığı
    p_tr = PROMPT_TR_CHARS / TR_CPT              # Türkçe hâli
    r_en = REPLY_EN_CHARS / EN_CPT               # cevap İngilizce token
    r_tr = r_en * RATIO                          # aynı cevap Türkçe olsaydı
    saved_in_now = p_tr - p_en                   # bu turun yeni girdisi
    saved_out = r_tr - r_en                      # bu turun çıktısı
    saved_hist = 0.0                             # geçmişin tekrar gönderilmesi
    for k in range(1, TURNS):
        saved_hist += k * (saved_in_now + saved_out)
    return {
        "saved_input_tokens": TURNS * saved_in_now + saved_hist,
        "saved_output_tokens": TURNS * saved_out,
        "translated_chars": TURNS * (PROMPT_TR_CHARS + REPLY_EN_CHARS),
        "baseline_tokens_tr": sum(
            p_tr + r_tr + k * (p_tr + r_tr) for k in range(TURNS)
        ),
    }


def main():
    c = conversation()
    hist_cost_factor = 1 - CACHE_HIT_SHARE * 0.9  # önbellek okuması ~%10 fiyatına
    rows = []
    for llm, (pin, pout) in LLMS.items():
        value = (c["saved_input_tokens"] * hist_cost_factor * pin + c["saved_output_tokens"] * pout) / 1e6
        for mt, (price, _free) in MT.items():
            cost = c["translated_chars"] * price / 1e6
            rows.append({"llm": llm, "mt": mt, "saved_usd": round(value, 4),
                         "translation_usd": round(cost, 4),
                         "net_usd": round(value - cost, 4)})

    # Ücretsiz kota ile ayda kaç sohbet bedava çevrilir?
    chars = c["translated_chars"]
    free = {mt: (q / chars if q != float("inf") else None) for mt, (_, q) in MT.items() if q}

    # Başabaş: çeviri kaç $/1M karakter olursa kazanç = maliyet?
    breakeven = {}
    for llm, (pin, pout) in LLMS.items():
        value = (c["saved_input_tokens"] * pin + c["saved_output_tokens"] * pout) / 1e6
        breakeven[llm] = round(value / chars * 1e6, 2)

    out = {"assumptions": {"ratio_o200k": RATIO, "tr_chars_per_token": TR_CPT, "en_chars_per_token": EN_CPT,
                           "prompt_tr_chars": PROMPT_TR_CHARS, "reply_en_chars": REPLY_EN_CHARS, "turns": TURNS,
                           "cache_hit_share": CACHE_HIT_SHARE},
           "conversation": {k: round(v) for k, v in c.items()},
           "saving_share_of_text_tokens": round(1 - 1 / RATIO, 3),
           "rows": rows, "free_conversations_per_month": free, "breakeven_usd_per_million_chars": breakeven}
    (HERE / "results/cost_model.json").write_text(json.dumps(out, indent=2, ensure_ascii=False, default=str))

    print(f"\nProfil: {TURNS} turluk sohbet, mesaj {PROMPT_TR_CHARS} kr, cevap {REPLY_EN_CHARS} kr, oran {RATIO}")
    print(f"Kazanılan token: girdi {c['saved_input_tokens']:.0f}, çıktı {c['saved_output_tokens']:.0f}; "
          f"çevrilen karakter {c['translated_chars']}")
    print(f"Metin tokenlarında tasarruf payı: %{(1 - 1 / RATIO) * 100:.0f}\n")
    print(f"{'Model':26}{'Kazanç $':>10}  Başabaş çeviri fiyatı ($/1M kr)")
    for llm in LLMS:
        r = next(x for x in rows if x["llm"] == llm)
        print(f"{llm:26}{r['saved_usd']:>10.4f}  {breakeven[llm]:>8}")
    print("\nÇeviri maliyeti (bir sohbet):")
    for mt, (price, _) in MT.items():
        print(f"  {mt:40} ${c['translated_chars'] * price / 1e6:.4f}")
    print("\nÜcretsiz kotayla ayda çevrilebilecek sohbet:")
    for mt, n in free.items():
        print(f"  {mt:40} {'sınırsız' if n is None else f'{n:.0f}'}")


if __name__ == "__main__":
    main()
