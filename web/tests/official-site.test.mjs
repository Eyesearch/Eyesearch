// A named scheme the index knows but cannot read is answered with the site that
// publishes it, not with an empty page. "No results" and "we cannot read that
// site" are different statements and only one of them is actionable.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../base.css", import.meta.url), "utf8");
const strings = readFileSync(
  new URL("../home/menu/language-selector/lang-switcher.js", import.meta.url),
  "utf8",
);

test("the empty page asks for the official site before saying there is nothing", () => {
  const official = app.indexOf("renderOfficial(payload.official)");
  const empty = app.indexOf("renderEmpty(t(\"noResultsFor\")");

  assert.ok(official > -1, "renderPayload never checks payload.official");
  assert.ok(empty > -1, "the no-results fallback is gone");
  assert.ok(official < empty, "the official site is checked after the empty page");
});

test("the official link is a real link to the domain", () => {
  assert.match(app, /link\.href = `https:\/\/\$\{official\.domain\}\/`/);
  assert.match(app, /rel = "noopener noreferrer"/);
});

test("a payload without an official domain still shows the empty state", () => {
  assert.match(app, /if \(!els\.cards \|\| !official \|\| !official\.domain\) return false;/);
});

test("the wording says the site exists", () => {
  assert.match(strings, /officialTitle:/);
  assert.match(strings, /officialBody:/);
  assert.match(strings, /The answer is not that it does not exist/);
});

test("the link is styled", () => {
  assert.match(css, /\.official-link \{/);
});
