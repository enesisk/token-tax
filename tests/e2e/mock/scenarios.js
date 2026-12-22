// Uçtan uca test senaryoları: kullanıcının yazdığı Türkçe mesaj ve sahte modelin İngilizce cevabı.
export const SCENARIOS = {
  chatgpt: {
    prompt:
      "JavaScript'te `items.reduce((a, b) => a + b.price)` neden [object Object] döndürüyor? Trendyol sipariş raporumda toplam fiyatı hesaplamak istiyorum.",
    reply: [
      "<p>The problem is that <code>reduce()</code> starts without an initial value, so the first accumulator is the whole first object.</p>",
      "<p>When JavaScript adds an object and a number, it converts the object to the string <strong>[object Object]</strong>.</p>",
      "<p>Give <code>reduce()</code> a starting value of <code>0</code>:</p>",
      "<pre><code>const total = items.reduce((sum, item) =&gt; sum + item.price, 0);</code></pre>",
      "<ul><li>The second argument sets the initial value.</li><li>Now each step adds a number to a number.</li></ul>",
      "<p>If some prices are strings, wrap them with <code>Number()</code> first.</p>",
    ],
  },
  claude: {
    prompt:
      "Yılbaşı kampanyası için Acar Home'un porselen yemek takımına kısa bir Instagram metni yazar mısın? Ton samimi ama abartısız olsun.",
    // Gerçek Claude'da araç kullanımı olunca cevap birden çok metin bloğuna bölünür.
    preamble: "<p>I'll check what usually works for dinnerware posts first.</p>",
    reply: [
      "<p>Here is a short caption you can use:</p>",
      "<blockquote><p>This New Year, set the table for the people who matter. Our porcelain dinnerware set serves six and is dishwasher safe, so you can spend more time at the table and less time cleaning up.</p></blockquote>",
      "<p>A few tips:</p>",
      "<ol><li>Post it with a photo of a fully set table.</li><li>Add one clear call to action, such as a link in your bio.</li></ol>",
    ],
  },
};
