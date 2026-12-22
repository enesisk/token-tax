# Token Tax — Araştırma Raporu

**Tarih:** 20 Aralık 2026 · **Hazırlayan:** Enes Işık (Claude ile birlikte)
**Soru:** ChatGPT ve Claude'a Türkçe yazmak yerine metni araya giren bir çevirmenle İngilizceye çevirip göndermek ölçülebilir bir fayda sağlar mı? Sağlıyorsa kimin için?

---

## Kısa sonuç

1. **Vergi gerçek ve modele göre değişiyor.** Aynı haber metninin Türkçesi **Claude Opus 5.6'da 1,70 kat**, GPT-4o/GPT-5'te 1,41 kat token tutuyor. Sohbet tarzı metinde GPT-4o/GPT-5 oranı **1,32**, yani metin tokenlarında **yaklaşık %24 tasarruf**. Claude sohbet setinde henüz ölçülmedi.
2. **Ücretli çeviriyle para hesabı tutmuyor.** 10 mesajlık tipik bir sohbette DeepL veya Google'a ödenen çeviri ücreti, kazanılan token değerinin **7 ile 130 katı**. Hesap yalnızca bedava çeviriyle tutuyor. Chrome'un cihaz içi çevirmeni (ücretsiz ve özel) bu yüzden varsayılan motor oldu.
3. **Abonelikte fayda platforma göre değişiyor.** ChatGPT, Ağustos 2026'dan beri ücretsiz ve Go planlarında metin mesajını sınırlamıyor. Orada token tasarrufunun limite etkisi yok. Claude'da limit mesaj ve sohbet uzunluğuna bağlı, yani tasarruf doğrudan daha fazla mesaja dönüşüyor.
4. **En güçlü kullanıcı kitlesi:** Claude Pro/Max'ta uzun sohbet yapan ve limite takılan Türkçe kullanıcılar, sonra API ile kendi uygulamasını yazan geliştiriciler. "Para kazandırır" vaadi yerine "aynı limitle daha uzun sohbet + Türkçe konforu + gizlilik" mesajı dürüst olan.
5. **Rakip var ama boşluk da var.** En büyük benzer eklenti Korece/Japonca odaklı Prompt Genie (~300 bin kullanıcı). Türkçeye odaklanan, Claude'u da destekleyen, cihaz içi çeviri yapan ve gerçek token sayımı gösteren bir araç bulamadım.

---

## 1. Fikri ölçmek: fark gerçekten ne kadar?

### Yöntem

- **Tokenizer'lar** (hepsi yerel, ağsız): OpenAI `o200k_base` (GPT-4o, GPT-4.1, GPT-5 ailesi), OpenAI `cl100k_base` (GPT-4/3.5), Anthropic'in yayımladığı tek yerel tokenizer (Claude 2 dönemi), Gemini/Gemma (256k sözlük), Llama 3, Qwen 2.5, DeepSeek V3.
- **Veri 1, sohbet seti:** Bu proje için yazılmış 36 Türkçe–İngilizce paralel çift (`bench/data/chat_parallel.jsonl`). Günlük, e-ticaret, teknik, akademik, iş, uzun prompt ve model cevabı olmak üzere 7 kategoride.
- **Veri 2, haber seti:** Microsoft NTREX-128 (newstest2019), İngilizce kaynak ve profesyonel Türkçe, İtalyanca, İspanyolca çevirileriyle 1.997 cümle (CC BY-SA 4.0).
- Kod: `bench/measure.mjs`, sonuç: `bench/results/summary.json`, satır bazında `per_item.csv`.

![Tokenizer bazında TR/EN oranı](img/token-tax-ratio.png)

| Tokenizer (kullanan modeller) | Sohbet TR/EN | Haber TR/EN | Haber IT/EN | Haber ES/EN | TR karakter/token |
|---|---:|---:|---:|---:|---:|
| **Claude Opus 5.6** (sayım servisi) | ölçülmedi | **1,70** | 1,47 | 1,40 | 1,86 |
| o200k: GPT-4o, GPT-5 | **1,32** | 1,41 | 1,38 | 1,25 | 3,56 |
| cl100k: GPT-4 (eski) | 1,74 | 1,88 | 1,54 | 1,44 | 2,65 |
| Claude 2 dönemi (2023, artık kullanılmıyor) | 2,01 | 2,14 | 1,71 | 1,55 | 2,26 |
| Gemini/Gemma | **1,23** | 1,39 | 1,26 | 1,20 | 3,65 |
| Llama 3 | 1,29 | 1,39 | 1,54 | 1,44 | 3,58 |
| Qwen 2.5 | 1,49 | 1,59 | 1,53 | 1,43 | 3,10 |
| DeepSeek V3 | 1,84 | 1,98 | 1,46 | 1,41 | 2,51 |

### Örnekler (o200k, GPT-5 ailesi)

| Metin | TR token | EN token | Oran |
|---|---:|---:|---:|
| "Porselen yemek takımı için ürün açıklaması yazmanı istiyorum…" | 47 | 34 | 1,38 |
| "Şu kod neden hata veriyor anlamadım: `const total = …`" | 42 | 39 | 1,08 |
| Depo taşıma planı (uzun prompt, 500 karakter) | 138 | 109 | 1,27 |

### Gözlemler

- **Kod oranı düşürüyor.** Teknik kategoride oran 1,15, akademik/iş metinlerinde 1,4–1,5. Kod her iki dilde aynı olduğundan çevrilecek bir şey yok.
- **Cevaplar da vergiye tabi.** Model cevabı tarzındaki metinlerde oran 1,36 (o200k). Türkçe cevap isteyen kullanıcı çıktıda da fazla ödüyor. Çıktı tokenı girdiden 5–8 kat pahalı olduğu için asıl kazanç burada.
- **İtalyanca ve İspanyolca da etkileniyor** ama Türkçe kadar değil. İspanyolca, o200k'de 1,25.
- **Güncel Claude ölçüldü (ek, 22 Aralık 2026).** Claude Opus 5.6'da aynı haber metninin Türkçesi İngilizcesinden **1,70 kat** token tutuyor (143.021 / 83.984). GPT-4o/GPT-5'te bu oran 1,41. Ölçüm Anthropic'in `count_tokens` servisiyle, NTREX-128'in 124 çevirisinde yapıldı; servis sayıların tahmini olduğunu belirtiyor. Haber metninde bu, İngilizceye çevrilen metin tokenlarında yaklaşık %41 azalma demek. Sohbet setinde Claude henüz ölçülmedi. Tablodaki "Claude 2 dönemi" satırını güncel Claude için kullanmayın.
- **Dış kaynakla tutarlı.** Towards AI'daki bağımsız bir yazı Türkçe için modele göre 1,3–2,2 kat aralığı veriyor; GPT-5 kuşağı için yaklaşık 1,3. Bizim ölçümümüz (1,32) bununla örtüşüyor.

---

## 2. Hesap tutuyor mu?

### Model (`bench/cost_model.py`)

Varsayılan profil: 10 mesajlık sohbet, kullanıcı mesajı 400 karakter, model cevabı 2.500 karakter. Her turda geçmiş yeniden gönderiliyor (önbellek yok, yani tasarruf için en iyimser senaryo). Oran 1,32 (o200k).

- Sohbet başına kazanılan token: **~8.750 girdi + ~1.600 çıktı**
- Sohbet başına çevrilen karakter: **29.000** (giden ve gelen)

![Kazanç ve maliyet](img/cost-vs-saving.png)

| | 10 turluk sohbette |
|---|---:|
| Kazanç, GPT-5 mini | $0,005 |
| Kazanç, GPT-5.2 ($1,75 / $14 per 1M) | $0,038 |
| Kazanç, Claude Sonnet ($3 / $15) | $0,051 |
| Kazanç, Claude Opus 4.7 ($5 / $25) | $0,084 |
| Maliyet, Google Cloud NMT ($20 / 1M karakter) | $0,58 |
| Maliyet, DeepL API Pro ($25 / 1M karakter + $5,49/ay) | $0,73 |
| Maliyet, Chrome yerleşik çevirmen | **$0** |
| Maliyet, DeepL API Free (500 bin karakter/ay) | $0, ayda ~17 sohbet |

**Başabaş çeviri fiyatı** (kazancı tam karşılayan fiyat): GPT-5 mini için $0,19, GPT-5.2 için $1,31, Opus 4.7 için $2,90 per 1M karakter. Piyasadaki klasik çeviri API'leri $20–25 seviyesinde, yani 7 ile 130 kat pahalı.

### Kullanıcı tipine göre

| Kullanıcı | Token parası öder mi? | Gerçek fayda | Değerlendirme |
|---|---|---|---|
| **ChatGPT Ücretsiz/Go** | Hayır | Metin mesajı artık sınırsız. Fayda bağlam penceresi: aynı pencereye ~%30 daha fazla konuşma sığar, model sohbetin başını daha geç "unutur". | Zayıf |
| **ChatGPT Plus/Pro** | Hayır | Limit mesaj sayısı üzerinden işliyor, token değil. Fayda yine bağlam ve okuma konforu. | Zayıf–orta |
| **Claude Ücretsiz/Pro/Max** | Hayır | Limit mesaj uzunluğuna, ek dosyaya ve sohbet uzunluğuna göre hesaplanıyor. Metin tokenı ~%24 azalınca aynı 5 saatlik pencerede yaklaşık **%15–30 daha fazla mesaj**. Düşünme (reasoning) tokenları zaten İngilizce üretildiği için kazancı seyreltir. | **En güçlü** |
| **API kullanıcısı / geliştirici** | Evet | Ücretli çeviriyle zarar. Bedava çeviriyle sohbet başına birkaç sent. Asıl kazanç uzun bağlamlı, çok turlu işlerde. | Bedava çeviriyle orta |

**Not:** Kendi uygulamasını yazan geliştirici için ironik bir alternatif var: çeviriyi ucuz bir LLM'e (ör. GPT-5 mini) yaptırmak DeepL'den ucuz. Proje klasik çeviri kararıyla ilerledi; bu seçenek yol haritasında not olarak duruyor.

---

## 3. Kalite riski: çeviri anlamı bozarsa?

### Riskler

| Risk | Örnek | Etki |
|---|---|---|
| Kod bozulması | `items.reduce()` → "öğeler.azalt()" | Yanlış cevap |
| Teknik terim kayması | `customer_id`, `useEffect`, `ArrayList` | Model yanlış şeyi arar |
| Özel isim çevirisi | "Acar Home" → "Acar Ev" | Marka bozulur |
| Kültürel/ince anlam | Deyimler, resmiyet, mizah | Ton kaybı |
| Çift çeviri kaybı | TR→EN→model→EN→TR | Anlam kayması iki kez birikir |
| Tutarsız terim | Aynı kelime cevapta farklı çevrilir | Okuma güçleşir |

Akademik çalışmalar da ikiye bölünüyor. NAACL 2025'te yayımlanan bir çalışma, İngilizceye çevirinin İngilizce ağırlıklı modellerde NLP görevlerini iyileştirebildiğini ama her durumda en iyi seçenek olmadığını gösteriyor. Kültürel anlayış gerektiren görevlerde ana dilde sormak daha iyi sonuç veriyor.

### Eklentideki korumalar (hepsi testli)

1. **Maskeleme:** Kod blokları, satır içi kod, URL, e-posta, dosya yolu, `snake_case`/`camelCase`/`PascalCase` tanımlayıcılar, `{{şablon}}`, `@kullanıcı` ve kullanıcı sözlüğü çeviriye **hiç gitmez**. Yer tutucuya dönüşür, çeviri sonrası geri konur. Uçtan uca testte DeepL'e giden istekte kod ve marka adının hiç bulunmadığı doğrulanıyor.
2. **Doğrulama ve güvenli mod:** Çevirmen bir yer tutucuyu düşürürse veya çoğaltırsa eklenti bunu fark eder. Metni korunan parçalardan böler ve sadece düzyazıyı ayrı ayrı çevirir. Korunan hiçbir şey kaybolamaz.
3. **Kod blokları cevapta da korunur.** Cevap çevrilirken `<pre>` blokları hiç işlenmez, satır içi kod orijinal DOM düğümü olarak geri konur.
4. **Her zaman geri dönüş:** Her mesajın altında "Orijinali göster (EN)" düğmesi var. Kullanıcı modelin gerçekte ne gördüğünü ve yazdığını görebilir.
5. **Önizleme modu:** İsteğe bağlı. İngilizce metni kutuya yazar ve gönderme işini kullanıcıya bırakır.
6. **Alt+Enter:** Tek mesajı çevirmeden gönderir (kültürel/ince içerik için).
7. **Güvenli HTML:** Çeviri servisinden dönen metin beyaz listeyle temizlenir. `<script>`, olay öznitelikleri ve `javascript:` bağlantıları silinir.

### Ölçülmesi gereken (sonraki adım)

Gerçek kalite gerçek çevirmenle ölçülmeli. Öneri: 36 çiftlik seti DeepL Free ve Chrome çevirmeniyle gidiş-dönüş çevirmek, kod/terim koruma oranını otomatik saymak ve 20 örnekte insan puanı (1–5) vermek. Altyapı hazır (`bench/`).

---

## 4. Rakipler

| Ürün | Ne yapıyor | Eksiği (bu proje açısından) |
|---|---|---|
| **Prompt Genie** (Chrome, ~300 bin kullanıcı, 4,2★) | ChatGPT'de soruyu İngilizceye, cevabı kullanıcının diline çevirir. Daha hızlı, daha uzun cevap ve daha uzun hafıza vaadi var. | Kore merkezli. Odak Korece/Japonca. ChatGPT odaklı. Kullanım verisi toplama notu var. Token sayımı göstermiyor. |
| **Noam** (Chrome, ~1 bin kullanıcı) | ChatGPT çeviri asistanı | Küçük. Türkçeye özel değil. |
| **Token "optimizer"ları** (PromptWise, EcoPrompt, POTR, Cavebro…) | Prompt'u kısaltarak/yeniden yazarak token azaltır | Dil vergisini değil gereksiz kelimeyi hedefliyor. Bazıları ayrıca bir LLM'e istek atıyor. Cevaba dokunmuyor. |
| **Genel çeviri eklentileri** (Google Translate, Immersive Translate vb.) | Sayfayı çevirir | Giden mesajı çevirmez. Çift yönlü akış yok. Kodu korumaz. |
| **ChatGPT'nin kendi Translate sayfası** | Metin çevirisi | Sohbetin içine gömülü değil. |

**Boşluk:** Türkçe-öncelikli, ChatGPT **ve** Claude'da çalışan, varsayılanı **cihaz içi ve ücretsiz**, kod ve markayı koruyan, **gerçek token sayımını** gösteren bir araç.

---

## 5. Teknik yol ve kurallar

### Nasıl yakalıyoruz? (Uygulandı; ayrıntı: `docs/02-teknik-mimari.md`)

- **Giden:** `window` üzerinde capture aşamasında `keydown` (Enter) ve `click` (Gönder) dinlenir. Bu dinleyici sitenin kendi dinleyicilerinden önce çalışır. Metin Türkçeyse olay durdurulur, çevrilir, ProseMirror editörüne `execCommand` ile yazılır (editörün kendi durum yönetiminden geçer) ve sitenin kendi Gönder düğmesine tıklanır.
- **Gelen:** `MutationObserver` + kararlılık kontrolü. Cevap 1,2 sn değişmezse ve "Durdur"/`data-is-streaming` göstergesi yoksa çevrilir. Yarım cevap çevrilmez; testte akış boyunca tek çeviri isteği gittiği doğrulanıyor.
- **Görüntü:** Orijinal içerik gizlenir, Türkçe kopyası yanına konur. Sitenin kendi DOM'u değiştirilmez, sadece gizlenir. React'in yeniden çizdiği durumda çeviri yenilenir.
- **İç API çağrısı yok.** Eklenti ChatGPT/Claude'un sunucularına kendisi hiçbir istek atmaz. Sadece kullanıcının yaptığını (yazmak, Gönder'e basmak) onun adına yapar.

### Kullanım koşulları

- **OpenAI:** Kullanım koşulları veri veya çıktının otomatik ya da programatik olarak çekilmesini ve rate limit'lerin dolanılmasını yasaklıyor. Eklenti veri çekmiyor, otomatik istek atmıyor, limit dolanmıyor. Kullanıcının kendi yazdığı mesajı çevirip yine kullanıcının eylemiyle gönderiyor. Grammarly, çeviri eklentileri ve Prompt Genie aynı modelde çalışıyor. Risk düşük ama sıfır değil.
- **Anthropic:** Tüketici koşulları, API anahtarı ya da açık izin dışında bot veya script gibi otomatik araçlarla erişimi yasaklıyor. Eklentinin her gönderimi kullanıcının tek bir Enter/tıklamasına bağlı. Otomatik mesaj üretmiyor, döngü kurmuyor. Bu çizgi korunmalı: **otomatik gönderim, toplu işlem, sohbet dışa aktarma gibi özellikler eklenmemeli.**
- **Chrome Web Store:** Eklenti "web sitesi içeriği" işliyor, bu yüzden gizlilik politikası ve veri beyanı zorunlu. Taslak: `docs/04-gizlilik-politikasi.md`.

### Gizlilik

| Çevirmen | Metin nereye gidiyor? |
|---|---|
| Chrome yerleşik (varsayılan) | Hiçbir yere. Model cihazda çalışıyor; Google'a veri gönderilmiyor. |
| DeepL / Google | Kullanıcının kendi anahtarıyla doğrudan o servise. Eklentinin sunucusu yok. |

Not: Chrome Translator API **sadece masaüstü Chrome 138+**'da var. Mobilde, Firefox'ta ve Safari'de yok. Bu, ürünü masaüstüyle sınırlıyor.

---

## 6. Karar

**Devam edelim, ama doğru vaatle.**

- **Vaat:** "Türkçe yaz, Türkçe oku. Model İngilizce görsün: aynı limitte ~%20–30 daha uzun sohbet. Çeviri bilgisayarında yapılır, kimseye gitmez, ücretsiz."
- **Vaat edilmemesi gereken:** "Para kazandırır." Abonelikte para zaten token başına değil. API'de ücretli çeviriyle zarar ediliyor.
- **Hedef kitle (sırayla):**
  1. Claude Pro/Max kullanan, uzun sohbet yapan, limite takılan Türkçe kullanıcılar (öğrenci, yazılımcı, pazarlamacı)
  2. İngilizcesi orta seviyede olup İngilizce cevabın daha iyi olduğuna inanan kullanıcılar (Prompt Genie'nin kitlesi)
  3. API ile Türkçe uygulama yazan geliştiriciler (ileride kütüphane/SDK olarak)
- **MVP (bu repoda hazır):** Chrome eklentisi, ChatGPT ve Claude desteği, Chrome cihaz içi çevirmen, DeepL ve Google seçeneği, kod/marka koruması, gerçek token sayacı, EN/TR düğmesi, önizleme modu.
- **Gerçek sitede ilk hafta yapılacaklar:** `docs/03-yol-haritasi.md`

### Açık riskler

1. Siteler arayüzü değiştirince seçiciler bozulur. Tek dosyada (`sites.js`) toplandı; haftalık kontrol gerekir.
2. Chrome çevirmenin Türkçe kalitesi DeepL'den düşük olabilir; ölçülmeli.
3. Sohbet geçmişi sitede İngilizce kalır. Telefondan açınca İngilizce görünür (eklenti mobilde yok).
4. Düşünme (reasoning) modellerinde görünmeyen düşünme tokenları zaten İngilizce. Tasarruf payı görünür metinle sınırlı.
5. "Modelden İngilizce cevap iste" seçeneği her mesaja ~5 token ekliyor; kısa ve kod ağırlıklı mesajlarda kazancı yiyor. Testte bu görüldü, seçenek varsayılan olarak kapatıldı.

---

## Kaynaklar

- DeepL API fiyatı (Free 500 bin karakter/ay; Pro $5,49/ay + $25/1M karakter): https://www.g2.com/products/deepl-api/pricing
- Google Cloud Translation fiyatı (NMT $20/1M karakter, ilk 500 bin ücretsiz): https://cloud.google.com/products/translate/pricing
- Chrome Translator API (Chrome 138+, masaüstü, desteklenen diller, cihaz içi): https://developer.chrome.com/docs/ai/translator-api · https://developer.chrome.com/docs/modern-web-guidance/guides/built-in-ai/translator
- OpenAI GPT-5.2 fiyatı: https://developers.openai.com/api/docs/models/gpt-5.2 · GPT-5.4: https://openai.com/api/pricing/
- Claude fiyatları ve yeni tokenizer notu: https://platform.claude.com/en/docs/about-claude/pricing · Opus 4.7 tablo: https://www-cdn.anthropic.com/files/4zrzovbb/website/9e03129acc36d31970777d336f969bb53dc84355.pdf
- ChatGPT Free/Go metin limitinin kaldırılması (Ağustos 2026): https://www.pcworld.com/article/3208588/openai-is-finally-killing-chatgpt-text-chat-limits-for-free-users.html
- Claude kullanım limitleri: https://support.claude.com/en/articles/9797557 · https://support.anthropic.com/en/articles/8324991
- Türkçe token vergisi yazısı: https://pub.towardsai.net/the-invisible-tax-on-turkish-why-ai-costs-us-more-d748c2126011
- Liu vd., "Is Translation All You Need?" (NAACL 2025): https://arxiv.org/abs/2403.10258
- Prompt Genie: https://chromewebstore.google.com/detail/lhkgpdljnlplgbkonflbhifackjhjmdj · Noam: https://chromewebstore.google.com/detail/noam-chatgpt-translate-as/gleingaommnchbpcoddbjmgdlflkpmdh
- OpenAI kullanım koşulları: https://openai.com/policies/terms-of-use/ · Anthropic tüketici koşulları (otomatik erişim maddesi): https://anthropic.com/legal/archive/00a33a87-61a2-477f-b953-9f352a02bb46
- NTREX-128 veri seti: https://github.com/MicrosoftTranslator/NTREX
