// The Supabase library is pinned to one exact file and checked with an integrity hash.
// Run: node --test tests/library.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

test("every external script is pinned to an exact version and has an integrity hash", () => {
  const tags = [...html.matchAll(/<script\b[^>]*\bsrc="https?:\/\/[^"]+"[^>]*>/g)].map((m) => m[0]);
  assert.ok(tags.length >= 1, "expected the Supabase script");
  for (const tag of tags) {
    assert.match(tag, /@\d+\.\d+\.\d+\//, "exact version: " + tag);
    assert.match(tag, /\bintegrity="sha(256|384|512)-[A-Za-z0-9+/]+={0,2}"/, "integrity: " + tag);
    assert.match(tag, /\bcrossorigin="anonymous"/, "crossorigin: " + tag);
  }
});
