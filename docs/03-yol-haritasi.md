# Yol Haritası

## Şu an (v0.1, bu repo)

- [x] TR/EN token ölçümü, 7 tokenizer, 2 veri seti
- [x] Kullanıcı tipine göre maliyet modeli
- [x] Chrome eklentisi (ChatGPT + Claude), çift yönlü görünmez çeviri
- [x] Chrome cihaz içi çevirmen (varsayılan), DeepL ve Google (kendi anahtarınla)
- [x] Kod, marka, URL ve teknik terim koruması + güvenli mod
- [x] Gerçek token sayacı (o200k) ve popup'ta tasarruf göstergesi
- [x] 25 birim + 19 uçtan uca test

## Hafta 1: gerçek sitede doğrulama

- [ ] Eklentiyi kendi Chrome'una yükle (bkz. README), chatgpt.com ve claude.ai'de 20 gerçek mesajla dene
- [ ] Bozulan seçici varsa `sites.js`'i güncelle
- [ ] Chrome çevirmen ile DeepL Free kalitesini karşılaştır: 36 çiftlik set, gidiş-dönüş, 20 örnekte 1–5 puan
- [ ] `bench/count_claude.mjs` ile güncel Claude tokenizer'ında TR/EN oranını ölç (README'ye ekle)

## Hafta 2–3: yayına hazırlık

- [ ] Chrome Web Store geliştirici hesabı (tek seferlik ücret)
- [ ] Gizlilik politikası sayfası (taslak: `04-gizlilik-politikasi.md`), GitHub Pages'te yayınla
- [ ] Mağaza görselleri: `docs/img` altındaki ekran görüntüleri gerçek sitede yeniden çekilmeli
- [ ] Mağaza metni: "para kazandırır" değil, "aynı limitte daha uzun sohbet + gizli + ücretsiz"
- [ ] Hata bildirimi: popup'a "sorun bildir" bağlantısı (GitHub Issues)

## Ay 2: büyüme deneyi

- [ ] Türkçe açılış sayfası + 30 saniyelik ekran kaydı (aynı soru, sağda token farkı)
- [ ] Hikâye: "OpenAI Türkiye'den Altan Bey'in konferansta söylediği token vergisi". Ölçülmüş rakamla anlat (1,32×, %24)
- [ ] Hedef kanallar: üniversite toplulukları, Türk yazılımcı toplulukları, Ekşi/Reddit r/Turkey, LinkedIn
- [ ] Ölçü: 4 haftada 500 kurulum, %30 haftalık aktif kullanım

## Sonra (sırası kullanıcı geri bildirimine göre)

- [ ] Gemini ve Copilot desteği
- [ ] Edge (Translator API Edge 148+'da var)
- [ ] Firefox (Translator API yok; sadece DeepL/Google ile)
- [ ] Terim tutarlılığı: sohbet boyunca aynı kelimenin hep aynı çevrilmesi (sohbet sözlüğü)
- [ ] Geliştiriciler için npm paketi: `translateForLLM(text)` (maskeleme + çeviri + geri çeviri)
- [ ] Ucuz LLM ile çeviri seçeneği (GPT-5 mini, DeepL'den ucuz; ama "klasik çeviri" ilkesinden sapma)

## Yapılmayacaklar (kullanım koşulları)

- Otomatik mesaj gönderimi, toplu işlem, sohbet dışa aktarma
- ChatGPT/Claude'un iç API'lerine doğrudan istek
- Kullanıcı metnini kendi sunucumuza gönderme
