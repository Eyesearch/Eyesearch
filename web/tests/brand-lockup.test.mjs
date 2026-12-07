// The mark and the name are one line: mark first, name after it, no underline.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const web = new URL("../", import.meta.url);
const html = readFileSync(new URL("index.html", web), "utf8");
const css = readFileSync(new URL("base.css", web), "utf8");

const brandRule = () => css.match(/\.home-brand \{([\s\S]*?)\}/)[1];

test("the pair is a flex row, not an inline box", () => {
  assert.match(brandRule(), /display: flex;/);
  assert.match(brandRule(), /flex-wrap: nowrap;/);
  assert.match(brandRule(), /align-items: center;/);
});

test("the mark comes first in the markup", () => {
  const brand = html.match(/<a class="home-brand"[\s\S]*?<\/a>/)[0];
  assert.ok(brand.indexOf("<img") < brand.indexOf("home-title"));
});

test("no underline on the name, in any state", () => {
  assert.match(css, /\.home-brand,\n\.home-brand:hover,\n\.home-brand \.home-title \{\n  text-decoration: none;/);
});

test("the heading carries no margin of its own inside the row", () => {
  const title = css.match(/^\.home-title \{([\s\S]*?)\}/m)[1];
  assert.match(title, /margin: 0;/);
});

test("the space below the pair is set on the pair", () => {
  assert.match(brandRule(), /margin: 0 0 40px;/);
});

test("stylesheets are versioned, so an old copy cannot sit beside new html", () => {
  const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(links.length >= 6);
  for (const href of links) assert.match(href, /\?v=\d+$/, `${href} is unversioned`);
});
