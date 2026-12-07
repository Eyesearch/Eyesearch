// Quick links show the site's own icon, loaded from the site, with the letter
// tile underneath when there is none.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const web = new URL("../", import.meta.url);
const js = readFileSync(new URL("home/quick-links/quick-links.js", web), "utf8");
const css = readFileSync(new URL("base.css", web), "utf8");

test("the icon address is the site's own /favicon.ico", () => {
  assert.match(js, /new URL\("\/favicon\.ico", href\)/);
});

test("the image is built as an img, not a background", () => {
  assert.match(js, /document\.createElement\("img"\)/);
  assert.match(js, /icon\.loading = "lazy"/);
  assert.match(js, /icon\.referrerPolicy = "no-referrer"/);
});

test("a site with no icon leaves the letter showing", () => {
  assert.match(js, /icon\.addEventListener\("error"/);
  assert.match(js, /icon\.remove\(\)/);
  // the letter is in the tile before the image is
  assert.match(js, /tile\.append\(letter, icon\)/);
});

test("a loaded icon replaces the letter rather than sitting on it", () => {
  assert.match(js, /tile\.classList\.add\("has-icon"\)/);
  assert.match(css, /\.quick-tile\.has-icon \{\s*background: transparent;/);
  assert.match(css, /\.quick-tile\.has-icon \.quick-tile-letter \{\s*visibility: hidden;/);
});

test("the tint is a custom property so it can be dropped when an icon loads", () => {
  assert.match(js, /tile\.style\.setProperty\("--tint", link\.tint\)/);
  assert.match(css, /background: var\(--tint, var\(--bg-subtle\)\)/);
});
