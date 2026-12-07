// The menu is a drawer down the left edge, the theme button draws its own icon,
// and the product name is set at the size a product name is set at.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const web = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, web), "utf8");

const css = read("home/menu/menu-sheet/menu-sheet.css");
const sheet = read("home/menu/menu-sheet/menu-sheet.js");
const theme = read("home/menu/theme-selector/theme-toggle.js");
const base = read("base.css");

test("the menu is a full-height drawer, not a popover", () => {
  const rule = css.match(/\.menu-sheet \{([\s\S]*?)\}/)[1];
  assert.match(rule, /position: fixed/);
  assert.match(rule, /top: 0/);
  assert.match(rule, /bottom: 0/);
  assert.match(rule, /left: 0/);
  assert.doesNotMatch(rule, /border-radius/, "a rounded box is a popover");
});

test("the drawer takes a quarter of the window, within limits", () => {
  assert.match(css, /width: clamp\(260px, 26vw, 380px\)/);
  assert.match(css, /max-width: 86vw/);
});

test("the drawer is not a child of the app bar", () => {
  // backdrop-filter on the bar would become the containing block for a fixed
  // child, which is what made it a floating box.
  assert.match(sheet, /document\.body\.append\(scrim, sheet\)/);
  assert.doesNotMatch(sheet, /container\.append\(button, sheet\)/);
});

test("the bar stays above the drawer so the menu button can close it", () => {
  assert.match(base, /\.app-bar \{[\s\S]*?z-index: 40/);
  assert.match(css, /z-index: 30/);
});

test("the theme button draws an svg rather than typing an emoji", () => {
  assert.match(theme, /const MOON_SVG =/);
  assert.match(theme, /const SUN_SVG =/);
  assert.match(theme, /button\.innerHTML = next === "dark" \? MOON_SVG : SUN_SVG/);
  assert.doesNotMatch(theme, /\\u\{1F319\}/, "the moon emoji is still there");
});

test("the product name is set larger than a section heading", () => {
  const rule = base.match(/^\.home-title \{([\s\S]*?)\}/m)[1];
  const size = Number(rule.match(/clamp\(\s*(\d+)px/)[1]);
  assert.ok(size >= 38, `the title starts at ${size}px`);
});
