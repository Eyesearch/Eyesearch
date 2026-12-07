// Sixteen categories in one colour is a chip that only says it is a chip. The
// class is what lets a government notice be told from a news item at a glance.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const card = readFileSync(
  new URL("../results/result-cards/web-card.js", import.meta.url),
  "utf8",
);
const css = readFileSync(
  new URL("../results/result-cards/card-renderer.css", import.meta.url),
  "utf8",
);

// The sixteen codes the classifier assigns, from `app/schema_postgres.py`.
const CODES = [
  "GOV", "FIN", "LEGAL", "TECH", "EDU", "NEWS", "JOBS", "HEALTH",
  "TRANS", "UTIL", "COMM", "SOCIAL", "CORP", "FOOD", "MEDIA", "WEB",
];

test("every category the backend can send has a readable label", () => {
  for (const code of CODES) {
    assert.match(card, new RegExp(`\\b${code}:\\s*"`), `${code} has no label`);
  }
});

test("the badge carries the code as a class", () => {
  assert.match(card, /card-category-\$\{categoryCodeOf\(result\)\.toLowerCase\(\)\}/);
});

test("an unknown code is shown as itself rather than hidden", () => {
  assert.match(card, /return CATEGORY_LABELS\[code\] \|\| code;/);
});

test("a result with no category still gets a chip", () => {
  assert.match(card, /return raw \|\| "WEB";/);
});

test("the grouped colours cover every code", () => {
  for (const code of CODES) {
    assert.match(
      css,
      new RegExp(`\\.card-category-${code.toLowerCase()}\\b`),
      `${code} has no colour rule`,
    );
  }
});
