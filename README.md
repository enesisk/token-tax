# Token Tax

**Türkçe yaz, Türkçe oku. Model İngilizce görsün.**

ChatGPT ve Claude için bir Chrome eklentisi. Türkçe yazdığın mesaj gönderilmeden önce görünmeden İngilizceye çevrilir, modelin İngilizce cevabı sana Türkçe gösterilir. Kod, marka adı ve teknik terimler çeviriye hiç girmez. Varsayılan çevirmen Chrome'un **cihaz içi** çevirmeni: ücretsiz, anahtar istemez, metin bilgisayarından çıkmaz.

> *English summary:* A Chrome extension that measures and reduces the "token tax" Turkish speakers pay on LLMs. It invisibly translates prompts TR→EN and replies EN→TR on ChatGPT and Claude, protects code and names from translation, and shows real token counts. Includes a tokenizer benchmark across 7 tokenizers and a cost model.

![ChatGPT'de Token Tax](docs/img/chatgpt-demo.png)

## Neden?

Aynı anlamı taşıyan metin Türkçede daha fazla token tutuyor. Bunu 7 tokenizer ve 2 veri setiyle ölçtüm:

![Tokenizer bazında TR/EN oranı](docs/img/token-tax-ratio.png)

| | GPT-4o / GPT-5 | Gemini | Llama 3 | Qwen 2.5 | GPT-4 (eski) | DeepSeek V3 | Claude (eski) |
|---|---:|---:|---:|---:|---:|---:|---:|
| Türkçe / İngilizce token | **1,32×** | 1,23× | 1,29× | 1,49× | 1,74× | 1,84× | 2,01× |

GPT-5 ailesinde bu **metin tokenlarında ~%24 tasarruf** demek. Test senaryolarındaki model cevapları İngilizce yazıldığında, Türkçesine göre **~%27 daha az** token tuttu (488 / 665).

### 124 çeviride ölçüm

Aynı 1.997 cümlelik haber metnini NTREX-128'deki bütün dillerde saydım (`bench/measure_langs.mjs`, sonuçlar `bench/results/langs.csv`):

- Türkçenin fazladan yükü GPT-4'te %88'di, GPT-4o/GPT-5'te **%41**. Sorun gerçek ama küçülüyor.
- Türkçe GPT-4o/5'te 124 çeviri içinde **105. sırada**. Hintçe 1,59, Arapça 1,42; asıl ağır yük Divehi (10,6), Tibetçe (8,0), Laoca (7,9), Amharca (5,4) gibi dillerde.
- Türkçe karaktersiz yazmak ("tesekkurler") GPT-4o/5'te haber metninde token sayısını %6 artırıyor.
- Metin İngilizceden çevrildiği için oranlar bir miktar yukarı kaymış olabilir.

Kendi cümleni denemek için: `docs/site/index.html` (canlı tokenizer ve dil sıralaması).

### Dürüst kısım

- **Ücretli çeviri API'si ile para hesabı tutmuyor.** DeepL/Google, kazandırdığı tokenın 7–130 katı tutuyor. Hesap yalnızca bedava çeviriyle tutuyor; bu yüzden varsayılan çevirmen Chrome'un cihaz içi çevirmeni.
- **Asıl fayda abonelik limitlerinde, o da platforma göre değişiyor.** Claude'da limit mesaj ve sohbet uzunluğuna bağlı: aynı pencerede ~%15–30 daha fazla mesaj. ChatGPT Ücretsiz/Go metin mesajını Ağustos 2026'dan beri sınırlamıyor; orada fayda bağlam penceresi ve okuma konforu.
- Ayrıntılar, kaynaklar ve karar: **[Araştırma raporu](docs/01-arastirma-raporu.md)**

![Kazanç ve maliyet](docs/img/cost-vs-saving.png)

## Kurulum (2 dakika)

1. Bu repoyu indir: **Code → Download ZIP**, sonra zip'i aç (ya da `git clone`).
2. Chrome'da `chrome://extensions` adresini aç, sağ üstten **Geliştirici modu**nu aç.
3. **Paketlenmemiş öğe yükle** → `extension` klasörünü seç.
4. chatgpt.com veya claude.ai'yi aç, Türkçe yaz, Enter.

İlk kullanımda Chrome Türkçe–İngilizce dil modelini bir kez indirir; popup'taki **Dil modelini indir** düğmesiyle önceden de indirebilirsin. Chrome 138+ masaüstü gerekir. Diğer tarayıcılarda popup'tan DeepL (ücretsiz plan: ayda 500 bin karakter) veya Google seçilebilir.

| Kısayol | İş |
|---|---|
| `Enter` | Türkçeyse çevir ve gönder (İngilizceye dokunmaz) |
| `Alt+Enter` | Çevirmeden gönder |
| `Alt+T` | Sadece çevir, kutuya yaz, gönderme |
| "Orijinali göster (EN)" | Modelin gerçekte gördüğü / yazdığı metin |

<p>
  <img src="docs/img/claude-demo.png" width="62%" alt="Claude'da Token Tax">
  <img src="docs/img/popup.png" width="30%" alt="Popup: tasarruf ve ayarlar">
</p>

## Nasıl çalışıyor?

1. **Yakala:** Enter ve Gönder, sitenin kendi kodundan önce yakalanır. Metin Türkçe değilse hiçbir şey yapılmaz.
2. **Koru:** Kod blokları, `satır içi kod`, URL, e-posta, dosya yolu, `snake_case`/`camelCase` adlar ve senin "çevrilmeyecek kelimeler" listen yer tutucuya dönüşür. Bunlar çeviri servisine hiç gitmez.
3. **Çevir ve doğrula:** Çeviriden sonra her yer tutucu yerinde mi diye bakılır. Kayıp varsa sadece düzyazı parçaları ayrı ayrı çevrilir; kod asla kaybolmaz.
4. **Gönder:** İngilizce metin editöre yazılır, sitenin kendi Gönder düğmesine basılır. Eklenti siteye kendisi istek atmaz.
5. **Geri çevir:** Cevap akışı bitince paragraflar Türkçeye çevrilir. Kod blokları dokunulmadan kalır. Çeviriden dönen HTML beyaz listeyle temizlenir.
6. **Say:** Gönderilen ve gelen metin GPT-4o/GPT-5 tokenizer'ıyla gerçekten sayılır; popup'ta gösterilir.

Mimari ve kararlar: [docs/02-teknik-mimari.md](docs/02-teknik-mimari.md)

## Repo

```
extension/   Chrome eklentisi (derleme adımı yok, olduğu gibi yüklenir)
bench/       Token ölçümü (7 tokenizer), maliyet modeli, grafikler, Claude API sayım betiği
tests/unit   25 birim testi
tests/e2e    Gerçek Chrome + eklenti + sahte ChatGPT/Claude/DeepL, 21 adım
docs/        Araştırma raporu, mimari, yol haritası, gizlilik politikası taslağı
```

```bash
npm install
npm test            # birim testleri
npm run e2e         # uçtan uca (Chrome for Testing gerekir: CHROME_PATH)
npm run bench       # tokenizer ölçümü + maliyet modeli
node bench/count_claude.mjs   # güncel Claude tokenizer'ı (ANTHROPIC_API_KEY ile, ücretsiz uç nokta)
```

## Sınırlar

- Otomatik testler sahte ChatGPT/Claude sayfalarında geçiyor. Gerçek claude.ai'de elle denendi, gerçek chatgpt.com'da henüz denenmedi. Gerçek siteler arayüzü sık değiştirir; seçiciler bozulursa bakılacak ilk dosya `extension/src/content/sites.js`.
- Sohbet geçmişi sitede İngilizce saklanır; telefondan açınca İngilizce görünür.
- Düşünen (reasoning) modellerde görünmeyen düşünme tokenları zaten İngilizce; tasarruf görünür metinle sınırlı.
- Çeviri kalitesi motora bağlı. İnce, kültürel ya da duygusal içerikte `Alt+Enter` ile çevirmeden gönder.

## Lisans ve atıflar

Kod: MIT. `extension/vendor/o200k.js`: [gpt-tokenizer](https://github.com/niieani/gpt-tokenizer) (MIT). `bench/data/ntrex`: [NTREX-128](https://github.com/MicrosoftTranslator/NTREX), Microsoft, CC BY-SA 4.0.

Fikir: Altınbaş Üniversitesi'ndeki bir konuşmada duyduğum "Türkçe daha çok token yakıyor" gözlemi.
