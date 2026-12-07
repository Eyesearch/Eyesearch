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

test("the card asks the gateway, because the quote refuses a cross-origin fetch", () => {
  assert.match(gold, /import \{ fetchGold \} from "\.\.\/\.\.\/config\/api-config\.js"/);
  assert.match(gold, /const rate = await fetchGold\(\)/);
  assert.doesNotMatch(gold, /api\.gold-api\.com/, "the browser is still calling the quote directly");
});

test("a failed fetch says so and offers a retry, never a stale number", () => {
  assert.match(gold, /goldUnavailable/);
  assert.match(gold, /retry\.addEventListener\("click", \(\) => load\(\)\)/);
});

test("the rate is dated from the quote the gateway read", () => {
  assert.match(gold, /asOf: rate\.asOf/);
  assert.match(gold, /goldAsOf/);
});

test("a news item is a thumbnail, a title and its source", () => {
  assert.match(news, /thumb\.className = "news-thumb"/);
  assert.match(news, /text\.append\(title, host\)/);
  assert.match(news, /anchor\.append\(thumb, text\)/);
  assert.match(news, /thumb\.src = typeof result\.thumbnail === "string"/);
  assert.match(news, /host\.textContent = result\.channel/);
});

test("the news card asks the gateway, not the search index", () => {
  assert.match(news, /import \{ fetchNews \} from "\.\.\/\.\.\/config\/api-config\.js"/);
  assert.doesNotMatch(news, /searchWeb\(/);
});

test("a page with no icon still shows its title", () => {
  assert.match(news, /thumb\.addEventListener\("error", \(\) => thumb\.remove\(\)\)/);
});

test("the new card is in the precache", () => {
  assert.match(sw, /"\.\/home\/feed-cards\/gold-card\.js"/);
});

test("the quote's timestamp is shown as a date, not as ISO", () => {
  assert.match(gold, /function formatAsOf\(/);
  assert.match(gold, /new Intl\.DateTimeFormat\(lang === "kn" \? "kn-IN" : "en-IN", \{\s*dateStyle: "medium",\s*timeStyle: "short",/);
  assert.match(gold, /formatAsOf\(snapshot\.asOf, lang\)/);
});
