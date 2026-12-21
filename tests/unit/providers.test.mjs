import test from "node:test";
import assert from "node:assert/strict";
import { deepl, google, billedChars } from "../../extension/src/background/providers.js";

const fakeFetch = (status, body, capture) => async (url, init) => {
  capture && Object.assign(capture, { url, init, body: JSON.parse(init.body) });
  return { ok: status < 400, status, json: async () => body };
};

test("DeepL: ücretsiz anahtar (:fx) api-free uç noktasına, doğru gövdeyle gider", async () => {
  const cap = {};
  const out = await deepl(['Merhaba <x id="0"/>'], "tr", "en", "abc:fx", fakeFetch(200, { translations: [{ text: 'Hello <x id="0"/>' }] }, cap));
  assert.deepEqual(out, ['Hello <x id="0"/>']);
  assert.equal(cap.url, "https://api-free.deepl.com/v2/translate");
  assert.equal(cap.init.headers.Authorization, "DeepL-Auth-Key abc:fx");
  assert.equal(cap.body.target_lang, "EN-US");
  assert.equal(cap.body.source_lang, "TR");
  assert.equal(cap.body.tag_handling, "xml");
  assert.deepEqual(cap.body.ignore_tags, ["x"]);
});

test("DeepL: ücretli anahtar api.deepl.com'a gider; hata kodları Türkçe mesaja çevrilir", async () => {
  const cap = {};
  await deepl(["a"], "en", "tr", "pro-key", fakeFetch(200, { translations: [{ text: "b" }] }, cap));
  assert.equal(cap.url, "https://api.deepl.com/v2/translate");
  assert.equal(cap.body.target_lang, "TR");
  await assert.rejects(deepl(["a"], "tr", "en", "k", fakeFetch(456, {})), /kotası doldu/);
  await assert.rejects(deepl(["a"], "tr", "en", "", fakeFetch(200, {})), /anahtarı girilmemiş/);
});

test("Google: format=html ve anahtar sorguda", async () => {
  const cap = {};
  const out = await google(["Merhaba"], "tr", "en", "AIza x", fakeFetch(200, { data: { translations: [{ translatedText: "Hello" }] } }, cap));
  assert.deepEqual(out, ["Hello"]);
  assert.match(cap.url, /key=AIza%20x$/);
  assert.equal(cap.body.format, "html");
});

test("faturalanan karakter: DeepL etiketleri saymaz", () => {
  assert.equal(billedChars(['ab<x id="0"/>c'], "deepl"), 3);
  assert.equal(billedChars(['ab<x id="0"/>c'], "google"), 14);
});
