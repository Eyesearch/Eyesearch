// A card says how old its page is. An index cannot promise a page is current,
// and a card that says nothing asks the reader to assume it is.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const card = readFileSync(
  new URL("../results/result-cards/web-card.js", import.meta.url),
  "utf8",
);
const css = readFileSync(new URL("../base.css", import.meta.url), "utf8");

test("the card renders the crawl age when the server sent one", () => {
  assert.match(card, /crawledLabel\(result\.indexed_at\)/);
  assert.match(card, /className = "card-crawled"/);
});

test("no timestamp means no age line, not an empty one", () => {
  assert.match(card, /if \(!stamp \|\| typeof stamp !== "string"\) return "";/);
  assert.match(card, /if \(Number\.isNaN\(then\.getTime\(\)\)\) return "";/);
});

test("the wording is an age, not a timestamp", () => {
  assert.match(card, /Crawled just now/);
  assert.match(card, /Crawled yesterday/);
  assert.match(card, /days ago/);
  assert.match(card, /\$\{months\}.*ago/);
});

test("the age line is styled", () => {
  assert.match(css, /\.card-crawled \{/);
});
