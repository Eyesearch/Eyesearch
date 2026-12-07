// The name is capitalised, and the line under it is gone.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const web = new URL("../", import.meta.url);
const html = readFileSync(new URL("index.html", web), "utf8");
const css = readFileSync(new URL("base.css", web), "utf8");
const strings = readFileSync(new URL("home/menu/language-selector/lang-switcher.js", web), "utf8");

test("the name starts with a capital", () => {
  assert.match(html, /<h1 class="home-title">Eyesearch<\/h1>/);
  assert.doesNotMatch(html, />eyesearch</);
});

test("the tagline is gone from the page", () => {
  assert.doesNotMatch(html, /home-tagline/);
  assert.doesNotMatch(html, /data-i18n="tagline"/);
});

test("the tagline is gone from the stylesheet and the strings", () => {
  assert.doesNotMatch(css, /\.home-tagline\s*\{/);
  assert.doesNotMatch(strings, /tagline:/);
});

test("the heading keeps the space the tagline used to give it", () => {
  // The space below the pair is on the row now; the heading has none of its own.
  const brand = css.match(/^\.home-brand \{([\s\S]*?)\}/m)[1];
  const title = css.match(/^\.home-title \{([\s\S]*?)\}/m)[1];
  assert.match(brand, /margin: 0 0 40px/);
  assert.match(title, /margin: 0;/);
});
