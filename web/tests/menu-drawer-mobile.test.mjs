// On a phone the menu takes half the screen, and the half that is still the
// page closes it.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const web = new URL("../", import.meta.url);
const css = readFileSync(new URL("home/menu/menu-sheet/menu-sheet.css", web), "utf8");
const js = readFileSync(new URL("home/menu/menu-sheet/menu-sheet.js", web), "utf8");

const phone = () => css.match(/@media \(max-width: 640px\) \{([\s\S]*?)\n\}/)[1];

test("a phone gets half the width, not most of it", () => {
  assert.match(phone(), /\.menu-sheet \{\s*width: 50vw;/);
  // the desktop ceiling stays; the phone no longer stretches to it
  assert.match(phone(), /min-width: 210px;/);
});

test("the empty half is a tap target that closes the drawer", () => {
  assert.match(js, /scrim\.addEventListener\("click", \(\) => close\(\)\)/);
  assert.match(phone(), /\.menu-scrim \{\s*display: block;/);
});

test("the scrim sits under the drawer", () => {
  assert.match(phone(), /z-index: 29;/);
  assert.match(css, /\.menu-sheet \{[\s\S]*?z-index: 30;/);
});

test("it is transparent — a dim would make the panel a modal", () => {
  assert.match(phone(), /background: transparent;/);
});

test("the scrim is not on screen on a desktop", () => {
  const base = css.match(/^\.menu-scrim \{([\s\S]*?)\}/m)[1];
  assert.match(base, /display: none;/);
});

test("opening and closing carry the scrim with the drawer", () => {
  assert.match(js, /function close\(\) \{\s*sheet\.hidden = true;\s*scrim\.hidden = true;/);
  assert.match(js, /function open\(\) \{\s*sheet\.hidden = false;\s*scrim\.hidden = false;/);
});
