const test = require("node:test");
const assert = require("node:assert/strict");
const { kitDraft, kitRecipes } = require("../app/voicekit");

test("ordinary commands stay untouched", () => {
  for (const value of ["open downloads", "label Hello", "/unknown", "/constructor"])
    assert.equal(kitDraft(value), null);
});
test("templates need notes before preview", () => {
  assert.ok(kitDraft("/kit").help);
  for (const key of Object.keys(kitRecipes)) {
    assert.ok(kitDraft("/" + key).missing);
    const result = kitDraft("/" + key + " बैठक १० वाजता");
    assert.ok(result.prompt.endsWith("बैठक १० वाजता"));
    assert.match(result.prompt, /Do not use tools/);
  }
});
