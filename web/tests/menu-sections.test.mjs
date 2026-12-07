// The menu is a list of sections, each its own folder. These tests hold the
// shape: seven sections, each with a title and a mount, and a sheet that knows
// how to show them without leaving the page.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const root = new URL("../home/menu/", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");

const FOLDERS = [
  ["data-privacy", "data-privacy.js"],
  ["privacy-policy", "privacy-policy.js"],
  ["security", "security.js"],
  ["terms-of-use", "terms-of-use.js"],
  ["about", "about.js"],
  ["settings", "settings.js"],
  ["notifications", "notifications.js"],
];

test("every section the menu lists is a folder of its own", () => {
  for (const [folder, file] of FOLDERS) {
    const path = new URL(`${folder}/${file}`, root);
    assert.ok(existsSync(path), `${folder}/${file} is missing`);
  }
});

test("every section exports an id, a title and a mount", () => {
  for (const [folder, file] of FOLDERS) {
    const source = read(`${folder}/${file}`);
    assert.match(source, /export const id = "/, `${folder} has no id`);
    assert.match(source, /export function title\(\)/, `${folder} has no title`);
    assert.match(source, /export function mount\(/, `${folder} has no mount`);
  }
});

test("the sheet imports all seven and renders them in one panel", () => {
  const sheet = read("menu-sheet/menu-sheet.js");
  for (const [folder] of FOLDERS) {
    assert.match(sheet, new RegExp(`\\.\\./${folder}/`), `${folder} is not imported`);
  }
  assert.match(sheet, /export const SECTIONS = \[/);
  assert.match(sheet, /export function mountMenuSheet\(/);
});

test("the panel closes on Escape and on a click outside", () => {
  const sheet = read("menu-sheet/menu-sheet.js");
  assert.match(sheet, /event\.key === "Escape"/);
  assert.match(sheet, /if \(sheet\.contains\(event\.target\) \|\| button\.contains\(event\.target\)\) return;/);
});

test("the settings are real preferences with stored defaults", () => {
  const settings = read("settings/settings.js");
  assert.match(settings, /export const DEFAULTS = Object\.freeze\(\{/);
  assert.match(settings, /localStorage\.setItem/);
  assert.match(settings, /role", "switch"/);
});

test("the privacy policy carries the four sections a policy needs", () => {
  const policy = read("privacy-policy/privacy-policy.js");
  for (const key of ["privacyCollect", "privacyUse", "privacyNever", "privacyRights"]) {
    assert.match(policy, new RegExp(key), `${key} is missing`);
  }
});

test("the sheet has its own stylesheet, and the page loads it", () => {
  assert.ok(existsSync(new URL("menu-sheet/menu-sheet.css", root)));
  const index = readFileSync(new URL("../../index.html", root), "utf8");
  assert.match(index, /home\/menu\/menu-sheet\/menu-sheet\.css/);
});

test("the app mounts the sheet", () => {
  const app = readFileSync(new URL("../../app.js", root), "utf8");
  assert.match(app, /mountMenuSheet\(mount\("menu"\)/);
});
