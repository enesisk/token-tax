# Teknik Mimari

## Akış

```mermaid
sequenceDiagram
    actor U as Sen
    participant CS as Eklenti (content script)
    participant TR as Çevirmen<br/>(Chrome cihaz içi / DeepL / Google)
    participant S as ChatGPT / Claude
    U->>CS: Türkçe yazar, Enter
    CS->>CS: Türkçe mi? (lang.js)<br/>Kod, marka, URL'yi maskele (mask.js)
    CS->>TR: Sadece düzyazı (TR→EN)
    TR-->>CS: İngilizce
    CS->>CS: Yer tutucuları geri koy + doğrula<br/>(kayıp varsa güvenli mod)
    CS->>S: İngilizceyi kutuya yaz, sitenin Gönder düğmesine bas
    S-->>CS: İngilizce cevap (akış)
    CS->>CS: Akış bitti mi? (1,2 sn sabit + "Durdur" yok)
    CS->>TR: Cevap blokları (EN→TR), kod blokları hariç
    TR-->>CS: Türkçe
    CS->>U: Türkçe görünüm + "Orijinali göster (EN)"
```

## Dosyalar

```
extension/
├── manifest.json                  MV3. İzinler: storage + 3 çeviri alan adı
├── src/core/                      DOM'suz, Node'da test edilen çekirdek
│   ├── lang.js                    Kural tabanlı dil tespiti (TR/EN/IT/ES), kod ve URL'yi saymaz
│   ├── mask.js                    Koruma: maskele / geri koy / doğrula / parça parça yedek
│   ├── html.js                    Cevap bloklarını çeviriye hazırla, güvenli biçimde DOM'a geri koy
│   ├── translate.js               Hat: maskele → çevir → geri koy → (gerekirse) güvenli mod
│   └── chrome-translator.js       Chrome Translator API sarmalayıcısı (+ sayfa köprüsü yedeği)
├── src/content/                   Sayfaya giren kısım
│   ├── sites.js                   ChatGPT ve Claude seçicileri (arayüz değişirse tek düzeltilecek yer)
│   ├── composer.js                Mesaj kutusunu oku/yaz/gönder (ProseMirror + textarea)
│   ├── ui.js, content.css         Durum balonu, EN/TR düğmesi
│   ├── main.js                    Akışın kendisi
│   └── bridge-main.js             Sayfa dünyasında çalışan küçük çeviri köprüsü
├── src/background/                Service worker (ES modülü)
│   ├── sw.js                      Mesaj yönlendirme, gerçek token sayımı, istatistik
│   └── providers.js               DeepL ve Google çağrıları
├── src/popup/                     Ayarlar, tasarruf göstergesi, deneme kutusu
└── vendor/o200k.js                gpt-tokenizer (MIT): GPT-4o/GPT-5 tokenizer'ı, gerçek sayım için
```

Derleme adımı yok. Klasör Chrome'a olduğu gibi yüklenir. `vendor/o200k.js` hazır gelir; yeniden üretmek için `npm run build:vendor`.

## Kararlar ve nedenleri

| Karar | Neden |
|---|---|
| Varsayılan çevirmen Chrome cihaz içi | Maliyet modeli ücretli çevirinin kazançtan 7–130 kat pahalı olduğunu gösterdi. Ayrıca gizlilik açısından en temiz seçenek. |
| Capture aşamasında `window` dinleyicisi | Sitenin ProseMirror dinleyicisinden önce çalışır. Seçici bilmeden Enter'ı yakalar. |
| `execCommand('insertText')` ile yazma | ProseMirror'ın kendi `beforeinput` yolundan geçer, editör durumu senkron kalır. Başarısız olursa DOM + `input` olayı yedeği var. |
| Gönderirken sitenin kendi düğmesine tıklama | Sitenin iç API'sine dokunmuyoruz. Kullanıcının yapacağı eylemi yapıyoruz (kullanım koşulları açısından önemli). |
| Cevabı kopya üzerinde çevirme | Sitenin React ağacını değiştirmek hataya yol açar. Orijinal gizlenir, kopya yanına konur. |
| İki yer tutucu biçimi (`TTX0` / `<x id="0"/>`) | Düz metin çeviricisi XML'i bozabilir. DeepL/Google XML etiketini korur ve etiketler faturaya yazılmaz (DeepL). |
| Yer tutucu doğrulaması + güvenli mod | Çeviri motorları bazen yer tutucuyu düşürür veya çoğaltır. Bu durumda kod kaybolmaz. |
| Token sayımı arka planda | 2,8 MB'lık tokenizer her sekmeye yüklenmez, tek yerde durur. |
| "İngilizce cevap iste" varsayılan kapalı | Uçtan uca testte bu ek cümlenin kısa ve kod ağırlıklı mesajlarda kazancı sıfırladığı görüldü. |

## Testler

```bash
npm install
npm test          # 25 birim testi (dil tespiti, maskeleme, HTML güvenliği, sağlayıcılar, Chrome sarmalayıcı)
npm run e2e       # 19 adım, gerçek Chrome + eklenti + sahte ChatGPT/Claude/DeepL
```

Uçtan uca test şunları yapar:

- Yerel bir HTTPS sunucusu `chatgpt.com`, `claude.ai` ve `api-free.deepl.com`'u taklit eder. Chrome `--host-resolver-rules` ile bu adları yerel makineye yönlendirir. Böylece manifest eşleşmeleri ve DeepL kodu **değiştirilmeden** test edilir.
- Sahte sayfalarda **gerçek ProseMirror editörü** ve React benzeri akışlı cevap var.
- Chrome çevirmen yolu, sayfaya konan sahte bir `Translator` ve eklentinin sayfa köprüsü üzerinden test edilir.
- Ekran görüntüleri `docs/img/` klasörüne yazılır.

Gereken: Chrome for Testing (`CHROME_PATH`). Markalı Chrome 137+ `--load-extension` bayrağını desteklemiyor. Ayrıca 443 portu için yetki gerekir.

## Gerçek sitede kontrol listesi

Testler sahte sayfalarda geçiyor. Gerçek siteler sık değiştiği için ilk kurulumda şunlara bak:

1. chatgpt.com'da Türkçe yaz, Enter: balon "Çevriliyor…" sonra "Gönderildi ✓" diyor mu?
2. Cevap bitince altında "Orijinali göster (EN)" çıkıyor mu?
3. claude.ai'de aynısı.
4. Bir şey çalışmazsa: sağ tık > İncele, ilgili elemanın seçicisine bak, `src/content/sites.js` dosyasında listenin başına ekle. Tek dosya, tek satır.
