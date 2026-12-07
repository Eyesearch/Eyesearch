// The submit button is for thumbs. On a desktop the field has focus and Enter
// runs the query, so the round blue circle only competes with the text.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const web = new URL("../", import.meta.url);
const css = readFileSync(new URL("home/search-input/search-input.css", web), "utf8");
const js = readFileSync(new URL("home/search-input/search-input.js", web), "utf8");
const strings = readFileSync(new URL("home/menu/language-selector/lang-switcher.js", web), "utf8");

test("the button is hidden from 641px up", () => {
  const block = css.match(/@media \(min-width: 641px\) \{([\s\S]*?)\n\}/);
  assert.ok(block, "no desktop rule");
  assert.match(block[1], /\.search-submit \{\s*display: none;/);
});

test("it is hidden with css, not removed — Enter still submits the form", () => {
  assert.match(js, /submit\.type = "submit"/);
  assert.match(js, /form\.append\([^)]*submit/);
});

test("a phone still gets the button", () => {
  const phone = css.match(/@media \(max-width: 640px\) \{([\s\S]*?)\n\}/);
  assert.ok(phone, "no phone rule");
  assert.doesNotMatch(phone[1], /\.search-submit \{\s*display: none/);
});

test("the hint does not name a button that is not on screen", () => {
  assert.doesNotMatch(strings, /Press Enter or the search button/);
  assert.match(strings, /searchHint: "Press Enter to run a search\./);
});
