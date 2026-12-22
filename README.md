# Token Tax

**Türkçe yaz, Türkçe oku. Model İngilizce görsün.**

ChatGPT ve Claude için bir Chrome eklentisi. Türkçe yazdığın mesaj gönderilmeden önce görünmeden İngilizceye çevrilir, modelin İngilizce cevabı sana Türkçe gösterilir. Kod, marka adı ve teknik terimler çeviriye hiç girmez. Varsayılan çevirmen Chrome'un **cihaz içi** çevirmeni: ücretsiz, anahtar istemez, metin bilgisayarından çıkmaz.

> *English summary:* A Chrome extension that measures and reduces the "token tax" Turkish speakers pay on LLMs. It invisibly translates prompts TR→EN and replies EN→TR on ChatGPT and Claude, protects code and names from translation, and shows real token counts. Includes token counts for Claude Opus 5.6 and seven published tokenizers, a 124-translation comparison and a cost model. Turkish news text takes 70% more tokens than English on Claude Opus 5.6 and 41% more on GPT-4o/GPT-5.

![ChatGPT'de Token Tax](docs/img/chatgpt-demo.png)

## Neden?

Aynı anlamı taşıyan metin Türkçede daha fazla token tutuyor. Aynı haber metninin Türkçesi, İngilizcesine göre **Claude Opus 5.6'da %70**, GPT-4o/GPT-5'te **%41 fazla** token tutuyor.

![Model bazında TR/EN token oranı](docs/img/token-tax-ratio.png)

| Türkçe / İngilizce token | Claude Opus 5.6 | GPT-4o / GPT-5 | Gemini | Llama 3 | Qwen 2.5 | DeepSeek V3 | GPT-4 (eski) |
|---|---:|---:|---:|---:|---:|---:|---:|
| Haber metni (1.997 cümle) | **1,70×** | **1,41×** | 1,39× | 1,39× | 1,59× | 1,98× | 1,88× |
| Sohbet metni (36 çift) | ölçülmedi | 1,32× | 1,23× | 1,29× | 1,49× | 1,84× | 1,74× |

Claude Opus 5.6, Anthropic'in token sayım servisiyle ölçüldü; diğerleri kendi yayımlanmış tokenizer'larıyla yerelde sayıldı. İngilizceye çevrilen metinde azalma haber dilinde Claude'da **~%41**, GPT-5 ailesinde **~%29**; sohbet dilinde GPT-5 ailesinde **~%24**.

### 124 çeviride ölçüm

Aynı 1.997 cümlelik haber metnini (NTREX-128) bütün çevirilerinde saydım. İngilizce = 1,00.

- **Claude Opus 5.6'da Türkçe, İngilizceden %70 fazla token tutuyor.** GPT-4o/GPT-5'te bu fark **%41**.
- Yük modele göre değişiyor. Claude'da Türkçe 75., GPT-4o/5'te 105. sırada. Bulgarca, Rusça ve Ukraynaca Claude'da daha hafif, Almanca, Arapça ve Hintçe daha ağır.
- OpenAI tarafında yük küçülüyor: Türkçe GPT-4'te %88'di.
- Türkçe karaktersiz yazmak ("tesekkurler") GPT-4o/5'te haber metninde token sayısını %6 artırıyor.

| Dil | Claude Opus 5.6 | GPT-4o / GPT-5 | GPT-4 (eski) | Gemma |
|---|---:|---:|---:|---:|
| Pencapça | 6,03 | 2,47 | 7,33 | 3,07 |
| Tibetçe | 4,67 | 7,95 | 10,99 | 3,64 |
| Divehi | 3,76 | 10,58 | 10,51 | 5,70 |
| Amharca | 2,57 | 5,45 | 7,18 | 3,04 |
| Yunanca | 2,41 | 2,10 | 4,88 | 2,25 |
| Hintçe | 2,21 | 1,59 | 4,76 | 1,93 |
| Arapça | 1,86 | 1,42 | 3,07 | 1,53 |
| Azerbaycanca | 1,85 | 1,63 | 2,46 | 1,98 |
| **Türkçe** | **1,70** | **1,41** | 1,88 | 1,39 |
| Almanca | 1,70 | 1,29 | 1,55 | 1,24 |
| İtalyanca | 1,47 | 1,38 | 1,54 | 1,26 |
| Fransızca | 1,45 | 1,34 | 1,56 | 1,35 |
| İspanyolca | 1,40 | 1,25 | 1,44 | 1,20 |
| Rusça | 1,37 | 1,46 | 2,45 | 1,42 |
| Japonca | 1,27 | 1,67 | 2,25 | 1,17 |
| Çince (basit) | 1,15 | 1,25 | 1,87 | 1,09 |

<details>
<summary><b>124 çevirinin tamamı</b> (Claude'a göre sıralı)</summary>

| Dil | Claude Opus 5.6 | GPT-4o / GPT-5 | GPT-4 (eski) | Gemma |
|---|---:|---:|---:|---:|
| Pencapça | 6,03 | 2,47 | 7,33 | 3,07 |
| Kannada | 5,60 | 1,89 | 8,55 | 3,23 |
| Tibetçe | 4,67 | 7,95 | 10,99 | 3,64 |
| Birman | 4,42 | 3,20 | 10,98 | 5,49 |
| Lao | 4,41 | 7,85 | 9,06 | 4,63 |
| Malayalam | 4,14 | 1,99 | 9,14 | 3,36 |
| Dzongkha | 3,98 | 6,71 | 9,07 | 3,17 |
| Divehi | 3,76 | 10,58 | 10,51 | 5,70 |
| Khmer | 3,64 | 3,15 | 8,22 | 5,03 |
| Uygurca | 3,47 | 2,79 | 5,75 | 3,84 |
| Tamilce | 3,11 | 2,05 | 7,71 | 2,69 |
| Sinhali | 3,01 | 2,66 | 8,62 | 4,09 |
| Tigrinya | 2,88 | 5,39 | 7,04 | 3,13 |
| Yorubaca | 2,75 | 3,00 | 3,78 | 3,18 |
| Güceratça | 2,70 | 1,77 | 7,49 | 2,98 |
| Telugu | 2,68 | 1,80 | 7,86 | 2,75 |
| Tonga | 2,58 | 2,18 | 3,19 | 2,45 |
| Bengalce | 2,58 | 1,64 | 5,48 | 2,61 |
| Amharca | 2,57 | 5,45 | 7,18 | 3,04 |
| Kürtçe (Sorani) | 2,54 | 2,75 | 4,78 | 2,87 |
| Tayca | 2,46 | 1,80 | 3,89 | 1,74 |
| Yunanca | 2,41 | 2,10 | 4,88 | 2,25 |
| Marathi | 2,39 | 1,84 | 5,00 | 2,30 |
| Sindhi | 2,36 | 1,71 | 3,86 | 2,36 |
| Nepalce | 2,34 | 1,63 | 4,64 | 2,17 |
| Urduca | 2,30 | 1,60 | 4,17 | 1,91 |
| Gürcüce | 2,29 | 1,69 | 8,99 | 3,47 |
| Hmong | 2,27 | 1,73 | 2,56 | 2,26 |
| Hintçe | 2,21 | 1,59 | 4,76 | 1,93 |
| Ermenice | 2,15 | 1,70 | 8,86 | 2,84 |
| Venda | 2,15 | 2,06 | 2,51 | 2,25 |
| Setsvana | 2,11 | 1,95 | 2,31 | 2,12 |
| Peştuca | 2,07 | 1,74 | 3,84 | 2,29 |
| Tacikçe (Kiril) | 2,06 | 1,85 | 3,43 | 2,39 |
| Malgaşça | 2,04 | 1,82 | 2,27 | 2,06 |
| Moğolca | 2,03 | 1,83 | 3,60 | 2,55 |
| Kinyarwanda | 2,02 | 1,76 | 2,21 | 2,05 |
| Ewe | 2,01 | 2,07 | 2,43 | 1,98 |
| Türkmence | 1,98 | 1,70 | 2,46 | 2,10 |
| Kuzey Ndebele | 1,97 | 1,74 | 2,20 | 2,00 |
| Somalice | 1,97 | 1,68 | 2,11 | 1,89 |
| Özbekçe | 1,97 | 1,82 | 2,26 | 2,00 |
| İbo | 1,95 | 1,50 | 2,17 | 1,98 |
| Şona (Latin) | 1,94 | 1,76 | 2,18 | 1,91 |
| Tahiti | 1,94 | 2,04 | 2,32 | 2,19 |
| Bemba | 1,93 | 1,80 | 2,06 | 1,88 |
| Maltaca | 1,92 | 1,78 | 2,29 | 1,94 |
| İrlandaca | 1,91 | 1,79 | 2,22 | 2,05 |
| Sisvati | 1,91 | 1,78 | 2,12 | 1,93 |
| Başkırtça | 1,90 | 1,66 | 3,88 | 2,34 |
| Fiji | 1,89 | 1,82 | 2,12 | 1,90 |
| Galce | 1,88 | 1,64 | 2,03 | 1,87 |
| Farsça | 1,87 | 1,49 | 3,16 | 1,42 |
| Kuzey Sotho | 1,87 | 1,71 | 2,03 | 1,83 |
| Arapça | 1,86 | 1,42 | 3,07 | 1,53 |
| Azerbaycanca | 1,85 | 1,63 | 2,46 | 1,98 |
| Taşelit | 1,85 | 1,76 | 2,92 | 1,81 |
| Vietnamca | 1,84 | 1,47 | 2,40 | 1,36 |
| Nyanja | 1,84 | 1,60 | 2,04 | 1,79 |
| Darice | 1,83 | 1,54 | 3,20 | 1,50 |
| Zosa | 1,81 | 1,61 | 2,01 | 1,85 |
| Maori | 1,79 | 1,74 | 2,22 | 1,95 |
| Letonca | 1,78 | 1,86 | 2,37 | 1,85 |
| Svahili | 1,78 | 1,45 | 1,92 | 1,58 |
| Samoa | 1,76 | 1,69 | 2,07 | 1,88 |
| Hassaniye Arapçası | 1,75 | 1,50 | 2,85 | 1,57 |
| Hausa | 1,74 | 1,52 | 1,95 | 1,68 |
| Arnavutça | 1,74 | 1,76 | 2,14 | 1,95 |
| Filipince | 1,73 | 1,48 | 1,78 | 1,55 |
| Lüksemburgca | 1,73 | 1,59 | 1,88 | 1,67 |
| Kazakça | 1,72 | 1,60 | 3,66 | 2,30 |
| Fince | 1,72 | 1,52 | 1,92 | 1,56 |
| Zuluca | 1,72 | 1,53 | 1,90 | 1,75 |
| İbranice | 1,71 | 1,51 | 3,57 | 1,65 |
| **Türkçe** | **1,70** | **1,41** | 1,88 | 1,39 |
| Almanca | 1,70 | 1,29 | 1,55 | 1,24 |
| Kürtçe (Kurmanci) | 1,70 | 1,86 | 2,04 | 1,84 |
| Litvanca | 1,69 | 1,72 | 2,22 | 1,65 |
| Belarusça | 1,69 | 1,77 | 3,08 | 2,04 |
| Kırgızca | 1,68 | 1,58 | 3,25 | 2,22 |
| Tatarca | 1,66 | 1,67 | 3,44 | 2,08 |
| Korece | 1,66 | 1,51 | 2,42 | 1,67 |
| Baskça | 1,66 | 1,59 | 1,87 | 1,68 |
| Endonezce | 1,65 | 1,26 | 1,55 | 1,11 |
| Volofça | 1,65 | 1,60 | 1,77 | 1,61 |
| İzlandaca | 1,64 | 1,59 | 2,16 | 1,86 |
| Lehçe | 1,64 | 1,70 | 1,95 | 1,53 |
| Macarca | 1,61 | 1,80 | 2,14 | 1,68 |
| Malayca | 1,61 | 1,26 | 1,54 | 1,14 |
| Faroe | 1,59 | 1,57 | 1,98 | 1,75 |
| Felemenkçe | 1,57 | 1,27 | 1,60 | 1,34 |
| Slovakça | 1,54 | 1,62 | 2,02 | 1,55 |
| Oromo | 1,54 | 1,40 | 1,72 | 1,53 |
| Rumence | 1,54 | 1,62 | 1,87 | 1,55 |
| Estonca | 1,53 | 1,45 | 1,79 | 1,56 |
| Afrikaanca | 1,51 | 1,40 | 1,64 | 1,44 |
| Sırpça (Kiril) | 1,51 | 2,10 | 3,00 | 2,09 |
| Fula | 1,49 | 1,47 | 1,63 | 1,51 |
| Hırvatça | 1,48 | 1,49 | 1,83 | 1,61 |
| Slovence | 1,48 | 1,51 | 1,84 | 1,56 |
| Sırpça (Latin) | 1,48 | 1,51 | 1,85 | 1,62 |
| İtalyanca | 1,47 | 1,38 | 1,54 | 1,26 |
| Boşnakça | 1,47 | 1,47 | 1,82 | 1,59 |
| Fransızca | 1,45 | 1,34 | 1,56 | 1,35 |
| Fransızca (Kanada) | 1,45 | 1,32 | 1,54 | 1,32 |
| İspanyolca (Meksika) | 1,41 | 1,25 | 1,45 | 1,19 |
| Çekçe | 1,40 | 1,56 | 2,01 | 1,48 |
| İspanyolca | 1,40 | 1,25 | 1,44 | 1,20 |
| Katalanca | 1,40 | 1,43 | 1,65 | 1,47 |
| Makedonca | 1,39 | 1,78 | 2,75 | 1,81 |
| Ukraynaca | 1,39 | 1,76 | 2,91 | 1,68 |
| Portekizce | 1,38 | 1,22 | 1,46 | 1,22 |
| Norveççe Nynorsk | 1,37 | 1,33 | 1,54 | 1,33 |
| Rusça | 1,37 | 1,46 | 2,45 | 1,42 |
| Galiçyaca | 1,36 | 1,27 | 1,47 | 1,25 |
| Norveççe Bokmål | 1,36 | 1,31 | 1,50 | 1,29 |
| Danca | 1,34 | 1,33 | 1,53 | 1,30 |
| Bulgarca | 1,34 | 1,74 | 2,64 | 1,66 |
| Portekizce (Brezilya) | 1,33 | 1,16 | 1,39 | 1,16 |
| İsveççe | 1,31 | 1,31 | 1,51 | 1,26 |
| Japonca | 1,27 | 1,67 | 2,25 | 1,17 |
| Kantonca | 1,26 | 1,54 | 2,27 | 1,18 |
| Çince (geleneksel) | 1,19 | 1,43 | 2,10 | 1,14 |
| Çince (basit) | 1,15 | 1,25 | 1,87 | 1,09 |

</details>

**Yöntem ve sınırlar.** Claude'un güncel tokenizer'ı yayımlanmadı; o sütun 22 Aralık 2026'da Anthropic'in `count_tokens` servisiyle ölçüldü ve servis sayıların tahmini olduğunu belirtiyor (`bench/measure_claude_langs.mjs`, ham sayılar `bench/results/langs_claude.json`). Diğerleri yerelde sayıldı (`bench/measure_langs.mjs`). Her oran modelin kendi İngilizce sayımına göredir, yani "hangi model daha ucuz" sorusuna cevap vermez. Metin İngilizceden çevrildiği için oranlar bir miktar yukarı kaymış olabilir. Haber dilidir; sohbette oranlar değişir (GPT-4o/5'te Türkçe sohbet setinde 1,32).

### Canlı sayfa

Kendi cümleni yaz, modelin onu hangi parçalara böldüğünü gör. Kaynak: [`docs/site`](docs/site) (repoyu indirip `index.html`'i açman yeterli).

![Canlı tokenizer](docs/img/site-tokenizer.png)

![124 çevirinin token sıralaması](docs/img/site-124-dil.png)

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
6. **Say:** Gönderilen ve gelen metin GPT-4o/GPT-5 tokenizer'ıyla sayılır; popup'ta gösterilir. Claude güncel tokenizer'ını yayımlamadığı için oradaki sayılar tahmindir; 124 dil ölçümüne göre gerçek fark Claude'da daha büyük olabilir.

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
