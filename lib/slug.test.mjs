// Run: node --test lib/slug.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { uniqueSlug } from "./slug.ts";

test("a taken slug gets the next free number", () => {
  assert.equal(uniqueSlug("jesus", []), "jesus");
  assert.equal(uniqueSlug("jesus", ["jesus-christ"]), "jesus");
  assert.equal(uniqueSlug("jesus", ["jesus", "jesus-2"]), "jesus-3");
});
