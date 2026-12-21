# Token Tax — Gizlilik Politikası (taslak)

*Son güncelleme: 20 Aralık 2026. Yayından önce gözden geçirilmelidir; hukuki danışmanlık değildir.*

**Kısaca:** Token Tax'ın bir sunucusu yok. Yazdıklarını biz görmeyiz, saklamayız, satmayız.

## Hangi veriyi işliyor?

- **chatgpt.com ve claude.ai'de yazdığın mesajlar ve modelin cevapları.** Sadece çeviri için, sadece sen Enter'a bastığında ya da cevap ekranda tamamlandığında.
- **Ayarların ve istatistiklerin** (mesaj sayısı, token sayısı). Sadece tarayıcının yerel deposunda (`chrome.storage.local`).
- **Gönderdiğin mesajların Türkçe–İngilizce eşleşmesi** (en fazla 400 kayıt). Sayfayı yenilediğinde balonunda Türkçe metni gösterebilmek için yerelde tutulur.

## Veri nereye gidiyor?

| Seçtiğin çevirmen | Metin |
|---|---|
| Chrome yerleşik (varsayılan) | Bilgisayarından çıkmaz. Çeviri Chrome'un cihaz içi modeliyle yapılır. |
| DeepL | Kendi API anahtarınla doğrudan DeepL'e gider. DeepL'in gizlilik koşulları geçerlidir. |
| Google Cloud Translation | Kendi API anahtarınla doğrudan Google'a gider. Google'ın koşulları geçerlidir. |

Kod blokları, satır içi kod, URL'ler, e-postalar ve "çevrilmeyecek kelimeler" listendeki terimler çeviri servisine hiç gönderilmez.

## API anahtarları

Sadece tarayıcının yerel deposunda durur ve sadece ilgili servise gönderilir.

## Silme

Eklentiyi kaldırdığında tüm yerel veriler silinir. İstatistikleri popup'taki "Sıfırla" ile istediğin an silebilirsin.

## İletişim

GitHub Issues: (repo bağlantısı)
