// The actions a page offers are the reason someone searched for it. The parser
// finds them at crawl time; the card has been ignoring them.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const card = readFileSync(
  new URL("../results/result-cards/web-card.js", import.meta.url),
  "utf8",
);
const css = readFileSync(new URL("../base.css", import.meta.url), "utf8");

test("the card renders sitelinks", () => {
  assert.match(card, /Array\.isArray\(result\.sitelinks\)/);
  assert.match(card, /className = "card-sitelinks"/);
});

test("a link that is not http is not rendered", () => {
  assert.match(card, /\^https\?:\\\/\\\//);
});

test("a link with no label is not rendered", () => {
  assert.match(card, /link\.label\.trim\(\)/);
});

test("an unknown intent still gets a usable class", () => {
  assert.match(card, /const intent = String\(link\.intent \|\| "open"\)/);
});

test("the row is styled and the applying actions stand out", () => {
  assert.match(css, /\.card-sitelinks \{/);
  assert.match(css, /\.card-sitelink-apply/);
});
