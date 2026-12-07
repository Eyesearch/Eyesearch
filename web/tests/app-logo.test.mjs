// The mark sits at the far left of the bar, and it is the way home.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const web = new URL("../", import.meta.url);
const html = readFileSync(new URL("index.html", web), "utf8");
const css = readFileSync(new URL("base.css", web), "utf8");
const sw = readFileSync(new URL("sw.js", web), "utf8");

test("the bar holds controls only: the menu on the left, nothing else", () => {
  const left = html.match(/<div class="app-bar-left">([\s\S]*?)<\/div>/)[1];
  assert.ok(left.indexOf("mount-menu") > -1, "the menu is not on the left");
  assert.doesNotMatch(left, /app-logo|home-brand|Eyesearch/, "the brand is still in the bar");
});

test("the mark sits beside the name, in the hero", () => {
  const brand = html.match(/<a class="home-brand"[\s\S]*?<\/a>/)[0];
  assert.ok(brand.indexOf("<img") < brand.indexOf("home-title"), "the name comes before the mark");
  assert.match(brand, /<h1 class="home-title">Eyesearch<\/h1>/);
});

test("the mark is an image with no alt text to read twice", () => {
  assert.match(html, /<img class="home-brand-mark" src="\.\/assets\/icons\/logo-mark\.png\?v=\d+" alt=""/);
});

test("it is styled where it now lives", () => {
  assert.match(css, /\.home-brand \{/);
  assert.match(css, /\.home-brand-mark \{/);
  assert.doesNotMatch(css, /\.app-logo\b/);
});

test("it is in the precache, so it is there offline", () => {
  assert.match(sw, /"\.\/assets\/icons\/logo-mark\.png"/);
});

test("the tab icon is the new mark", () => {
  assert.match(html, /<link rel="icon" href="\.\/assets\/icons\/logo-32\.png\?v=\d+"/);
  assert.match(html, /<link rel="apple-touch-icon" href="\.\/assets\/icons\/logo-180\.png\?v=\d+"/);
  assert.doesNotMatch(html, /favicon\.svg/);
});
