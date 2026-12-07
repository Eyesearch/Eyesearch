// The field's edge and the line under it have to be readable, not sensed.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const web = new URL("../", import.meta.url);
const css = readFileSync(new URL("home/search-input/search-input.css", web), "utf8");
const base = readFileSync(new URL("base.css", web), "utf8");

const token = (name) => {
  const match = base.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, "i"));
  assert.ok(match, `--${name} is not defined`);
  return match[1];
};

const luminance = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
};

const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test("the hint is darker than the faintest text token", () => {
  const rule = css.match(/\.search-hint \{([\s\S]*?)\}/)[1];
  assert.match(rule, /color: var\(--text-muted\)/);
  const declaration = rule.match(/color:\s*([^;]+);/)[1];
  assert.doesNotMatch(declaration, /--text-faint/);
});

test("the hint clears 4.5:1 against the page", () => {
  const ratio = contrast(token("text-muted"), token("bg"));
  assert.ok(ratio >= 4.5, `--text-muted on --bg is ${ratio.toFixed(2)}:1`);
});

test("the field edge is stronger than a hairline", () => {
  const rule = css.match(/\.search-form \{([\s\S]*?)\}/)[1];
  assert.match(rule, /border: 1px solid var\(--text-faint\)/);
});

test("the field edge clears 3:1 against the page", () => {
  const ratio = contrast(token("text-faint"), token("bg"));
  assert.ok(ratio >= 3, `--text-faint on --bg is ${ratio.toFixed(2)}:1`);
});
