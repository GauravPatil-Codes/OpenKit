"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  matchCeosCommand,
  isLoopbackUrl,
  sendCeosAction,
} = require("../app/ceos-commands");

test("matches English, Marathi, and Hindi commands", () => {
  const cases = [
    ["Open My Work", "my-work", false],
    ["open my work.", "my-work", false],
    ["माझे काम उघडा", "my-work", false],
    ["मेरा काम खोलो", "my-work", false],
    ["Show my calendar", "calendar", false],
    ["माझे कॅलेंडर दाखवा", "calendar", false],
    ["मेरा कैलेंडर दिखाओ", "calendar", false],
    ["Open Teams Chat", "chat", false],
    ["टीम्स चॅट उघडा", "chat", false],
    ["टीम्स चैट खोलो", "chat", false],
    ["Open approvals", "inbox", true],
    ["मंजुऱ्या उघडा", "inbox", true],
    ["मंजूरियां खोलो", "inbox", true],
    ["Open Calculator", "calculator", false],
    ["कॅल्क्युलेटर उघडा", "calculator", false],
    ["कैलकुलेटर खोलो", "calculator", false],
  ];
  for (const [text, expectedId, sensitive] of cases) {
    const res = matchCeosCommand(text, "team_member");
    assert.equal(res.matched, true, text);
    assert.equal(res.commandId, expectedId, text);
    assert.equal(res.requiresConfirmation, sensitive, text);
  }
});

test("rejects unsupported, empty, and unknown role commands", () => {
  assert.equal(matchCeosCommand("", "team_member").reason, "empty");
  assert.equal(matchCeosCommand("delete all employees", "super_admin").reason, "unsupported");
  assert.equal(matchCeosCommand("Open My Work", "guest_external").reason, "role_denied");
});

test("enforces loopback IPC, token, and confirmation for sensitive actions", async () => {
  assert.equal(isLoopbackUrl("http://127.0.0.1:45678/abc"), true);
  assert.equal(isLoopbackUrl("https://ceos.kitintellect.com/api"), false);
  await assert.rejects(
    () => sendCeosAction("https://evil.example/ipc", "a".repeat(32), "Open My Work"),
    /non-loopback/,
  );
  await assert.rejects(
    () => sendCeosAction("http://127.0.0.1:45678/abc", "short", "Open My Work"),
    /token/,
  );
  const unconfirmed = await sendCeosAction(
    "http://127.0.0.1:45678/abc",
    "a".repeat(32),
    "Open approvals",
    { role: "project_manager", confirmed: false },
  );
  assert.equal(unconfirmed.ok, false);
  assert.equal(unconfirmed.reason, "confirmation_required");

  let captured;
  const ok = await sendCeosAction(
    "http://127.0.0.1:45678/abc",
    "a".repeat(32),
    "Open approvals",
    {
      role: "project_manager",
      confirmed: true,
      request: async (url, init) => {
        captured = { url, init };
        return { ok: true, json: async () => ({ verified: true }) };
      },
    },
  );
  assert.equal(ok.ok, true);
  assert.equal(captured.init.headers.Authorization, "Bearer " + "a".repeat(32));
});
