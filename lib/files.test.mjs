// Run: node --test lib/files.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  audioExtension,
  canOptimize,
  imageProblem,
  isImageSource,
  storagePath,
} from "./files.ts";

test("only small web images are accepted", () => {
  const ok = { name: "a.jpg", type: "image/jpeg", size: 1000 };
  assert.equal(imageProblem(ok), null);
  assert.match(imageProblem({ ...ok, type: "image/svg+xml" }), /JPG/);
  assert.match(imageProblem({ ...ok, size: 11 * 1024 * 1024 }), /10 MB/);
});

test("storagePath only returns files of the named bucket", () => {
  const base = "https://x.supabase.co/storage/v1/object/public";
  assert.equal(storagePath(`${base}/promises/2026/10/day%2001.jpg?v=1`, "promises"), "2026/10/day 01.jpg");
  assert.equal(storagePath(`${base}/prayers/a.webm`, "promises"), null);
  assert.equal(storagePath("/images/pastor.jpeg", "promises"), null);
  assert.equal(storagePath(null, "promises"), null);
});

test("audio extension follows the recorded type", () => {
  assert.equal(audioExtension("audio/mp4"), "m4a");
  assert.equal(audioExtension("audio/ogg"), "ogg");
  assert.equal(audioExtension("audio/webm"), "webm");
});

test("pasted cover links are used safely", () => {
  const db = "https://x.supabase.co";
  assert.equal(isImageSource("not a url"), false);
  assert.equal(isImageSource("//evil.example/a.jpg"), false);
  assert.equal(isImageSource("https://a.example/a.jpg"), true);
  assert.equal(canOptimize(`${db}/storage/v1/object/public/promises/a.jpg`, db), true);
  assert.equal(canOptimize("https://a.example/a.jpg", db), false);
  assert.equal(canOptimize("/images/a.jpg", db), true);
});
