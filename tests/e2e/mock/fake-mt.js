// Sahte çeviri motoru (DeepL taklidi ve Chrome Translator taklidi ortak kullanır).
// Girdi, yer tutucular {0} {1} ... biçimine normalize edilip sözlükte aranır; çıktıda yer tutucular
// sözlükteki SIRAYLA geri konur (gerçek çevirmen gibi kelime sırası değişebilir).
// Bilinmeyen metin "[?]" ile işaretlenip aynen döner; böylece test hangi metnin eksik olduğunu söyler.
export function normalize(s, format) {
  let k = String(s);
  if (format === "xml") k = k.replace(/<x id="(\d+)"\/>/g, "{$1}").replace(/<br\/>/g, "\n");
  else k = k.replace(/TTX(\d+)/g, "{$1}");
  return k.trim();
}

export function fakeTranslate(dict, s, dir, format) {
  const key = normalize(s, format);
  if (key.includes("\n")) {
    // Çok satırlı metin: gerçek servis gibi satır satır
    const lines = (format === "xml" ? String(s).split(/<br\/>/) : String(s).split("\n"));
    return lines.map((l) => (l.trim() ? fakeTranslate(dict, l, dir, format) : l)).join(format === "xml" ? "<br/>" : "\n");
  }
  const table = dict[dir] || {};
  let out = table[key];
  if (out == null) {
    // xml'de satır içi etiketleri yok sayarak bir kez daha dene
    const loose = key.replace(/<\/?(strong|em|b|i|a)[^>]*>/g, "");
    out = table[loose];
  }
  if (out == null) {
    (globalThis.__unknown = globalThis.__unknown || []).push({ dir, key });
    return "[?]" + s;
  }
  const lead = String(s).match(/^\s*/)[0], trail = String(s).match(/\s*$/)[0];
  out = format === "xml"
    ? out.replace(/\{(\d+)\}/g, '<x id="$1"/>').replace(/\n/g, "<br/>")
    : out.replace(/\{(\d+)\}/g, "TTX$1");
  return lead + out + trail;
}
