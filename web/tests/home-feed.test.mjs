// Weather and gold side by side, news with a thumbnail under them.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const web = new URL("../", import.meta.url);
const app = readFileSync(new URL("app.js", web), "utf8");
const css = readFileSync(new URL("base.css", web), "utf8");
const gold = readFileSync(new URL("home/feed-cards/gold-card.js", web), "utf8");
const news = readFileSync(new URL("home/feed-cards/news-card.js", web), "utf8");
const sw = readFileSync(new URL("sw.js", web), "utf8");

test("the pair is weather then gold, with the news under it", () => {
  assert.ok(app.indexOf("mountWeatherCard(weatherMount") < app.indexOf("mountGoldCard(goldMount"));
  assert.match(app, /pair\.append\(weatherMount, goldMount\)/);
  assert.match(app, /feed\.append\(pair, newsMount\)/);
});

test("the pair stays side by side down to a narrow phone", () => {
  const rule = css.match(/\.feed-pair \{([\s\S]*?)\}/)[1];
  assert.match(rule, /grid-template-columns: 1fr 1fr/);
});

test("the gold rate is computed from a quote and a rate, not typed", () => {
  assert.match(gold, /api\.gold-api\.com\/price\/XAU/);
  assert.match(gold, /api\.frankfurter\.app\/latest\?from=USD&to=INR/);
  assert.match(gold, /OUNCE_GRAMS = 31\.1034768/);
  assert.match(gold, /PURITY_24 = 0\.999/);
  assert.match(gold, /PURITY_22 = 0\.916/);
});

test("a failed fetch says so and offers a retry, never a stale number", () => {
  assert.match(gold, /goldUnavailable/);
  assert.match(gold, /retry\.addEventListener\("click", \(\) => load\(\)\)/);
});

test("the rate is dated", () => {
  assert.match(gold, /asOf: new Intl\.DateTimeFormat/);
  assert.match(gold, /goldAsOf/);
});

test("a news item is a thumbnail, a title and its source", () => {
  assert.match(news, /thumb\.className = "news-thumb"/);
  assert.match(news, /text\.append\(title, host\)/);
  assert.match(news, /anchor\.append\(thumb, text\)/);
});

test("a page with no icon still shows its title", () => {
  assert.match(news, /thumb\.addEventListener\("error", \(\) => thumb\.remove\(\)\)/);
});

test("the new card is in the precache", () => {
  assert.match(sw, /"\.\/home\/feed-cards\/gold-card\.js"/);
});
