// The mark sits at the far left of the bar, and it is the way home.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const web = new URL("../", import.meta.url);
const html = readFileSync(new URL("index.html", web), "utf8");
const css = readFileSync(new URL("base.css", web), "utf8");
const sw = readFileSync(new URL("sw.js", web), "utf8");

test("the mark is the first thing in the left cluster", () => {
  const left = html.match(/<div class="app-bar-left">([\s\S]*?)<\/div>/)[1];
  assert.ok(left.indexOf("app-logo") < left.indexOf("mount-menu"), "the logo is not first");
});

test("it is an image of the mark, with no alt text to read twice", () => {
  assert.match(html, /<img src="\.\/assets\/icons\/logo-mark\.png" alt="" width="28" height="28"/);
  assert.match(html, /aria-label="Eyesearch home"/);
});

test("the asset exists", () => {
  assert.ok(existsSync(new URL("assets/icons/logo-mark.png", web)));
});

test("it is styled to sit in the bar", () => {
  assert.match(css, /\.app-logo \{/);
  assert.match(css, /\.app-logo img \{\s*display: block;\s*width: 28px;\s*height: 28px;/);
});

test("it goes home, like the back arrow", () => {
  assert.match(html, /class="app-logo" href="\.\/" data-action="go-home"/);
});

test("it is in the precache, so it is there offline", () => {
  assert.match(sw, /"\.\/assets\/icons\/logo-mark\.png"/);
});
