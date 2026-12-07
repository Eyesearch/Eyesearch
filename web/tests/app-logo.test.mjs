// The mark sits at the far left of the bar, and it is the way home.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const web = new URL("../", import.meta.url);
const html = readFileSync(new URL("index.html", web), "utf8");
const css = readFileSync(new URL("base.css", web), "utf8");
const sw = readFileSync(new URL("sw.js", web), "utf8");

test("the mark is the first thing in the bar, and the menu is not beside it", () => {
  const left = html.match(/<div class="app-bar-left">([\s\S]*?)<\/div>/)[1];
  const right = html.match(/<div class="app-bar-right">([\s\S]*?)<\/div>/)[1];
  assert.ok(left.indexOf("app-logo") > -1, "the logo is not in the left cluster");
  assert.ok(left.indexOf("mount-menu") === -1, "the menu is still beside the logo");
  assert.ok(right.indexOf("mount-menu") > -1, "the menu is not with the other controls");
});

test("the name follows the mark", () => {
  const logo = html.match(/<a class="app-logo"[\s\S]*?<\/a>/)[0];
  assert.ok(logo.indexOf("<img") < logo.indexOf("app-logo-text"), "the name comes before the mark");
  assert.match(logo, /<span class="app-logo-text">Eyesearch<\/span>/);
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

test("the tab icon is the new mark", () => {
  assert.match(html, /<link rel="icon" href="\.\/assets\/icons\/logo-32\.png"/);
  assert.match(html, /<link rel="apple-touch-icon" href="\.\/assets\/icons\/logo-180\.png"/);
  assert.doesNotMatch(html, /favicon\.svg/);
});
