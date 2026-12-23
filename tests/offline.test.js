// Offline fallback: the page must not depend on the Supabase library loading.
// Run: node --test tests/offline.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

test("the Supabase client is created only when the library loaded", () => {
  const calls = [...html.matchAll(/supabase\.createClient\(/g)];
  assert.equal(calls.length, 1, "expected one createClient call");
  const line = html.slice(html.lastIndexOf("\n", calls[0].index), calls[0].index);
  assert.match(line, /SERVER_OFFLINE \? offlineClient\(\) :/);
  assert.match(html, /const SERVER_OFFLINE = !\(window\.supabase && typeof window\.supabase\.createClient === "function"\);/);
});

test("the offline client answers like Supabase, with nobody signed in", async () => {
  const src = html.slice(html.indexOf("function offlineClient()"));
  const body = src.slice(0, src.indexOf("\n}\n") + 3);
  const offlineClient = new Function(body + "return offlineClient;")();
  const db = offlineClient();
  assert.deepEqual(await db.auth.getSession(), { data: { session: null }, error: null });
  assert.equal((await db.auth.signInWithPassword({})).error.message, "server_unreachable");
  assert.equal((await db.rpc("get_today")).error.message, "server_unreachable");
  const q = await db.from("consent_requests").select("id").eq("status", "pending").order("created_at", {});
  assert.equal(q.error.message, "server_unreachable");
  const seen = await new Promise((done) => db.auth.onAuthStateChange((_e, session) => done(session)));
  assert.equal(seen, null);
});

test("the offline message exists in English and Arabic and is used", () => {
  assert.equal([...html.matchAll(/\n    errOffline: "/g)].length, 2, "errOffline in en and ar");
  assert.match(html, /if \(\/server_unreachable\/\.test\(m\)\) return "errOffline";/);
  assert.match(html, /if \(SERVER_OFFLINE\) return say\(t\("errOffline"\), true\);/);
});
