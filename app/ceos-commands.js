"use strict";
// Narrow, allowlisted CEOS command adapter for VoiceKit (English, Hindi, Marathi).
// Commands navigate the existing authenticated desktop portal over loopback IPC —
// never open a separate browser or transfer credentials.

const ALL_ROLES = Object.freeze([
  "super_admin",
  "executive",
  "project_manager",
  "project_lead",
  "it_admin",
  "hr_admin",
  "finance_head",
  "sales_agent",
  "team_member",
]);

const CEOS_COMMANDS = Object.freeze([
  {
    id: "my-work",
    route: "my-work",
    type: "navigate",
    label: "Open My Work",
    sensitive: false,
    roles: ALL_ROLES,
    phrases: [
      "open my work",
      "show my work",
      "go to my work",
      "my work",
      "माझे काम उघडा",
      "माझं काम उघडा",
      "माझे काम दाखवा",
      "माझं काम दाखवा",
      "माझे कार्य उघडा",
      "माझे कार्य दाखवा",
      "majhe kam ughda",
      "majhe kam dakhva",
      "मेरा काम खोलो",
      "मेरा काम दिखाओ",
      "मेरा कार्य खोलो",
      "mera kaam kholo",
      "mera kaam dikhao",
    ],
  },
  {
    id: "calendar",
    route: "calendar",
    type: "navigate",
    label: "Show my calendar",
    sensitive: false,
    roles: ALL_ROLES,
    phrases: [
      "show my calendar",
      "open my calendar",
      "open calendar",
      "show calendar",
      "my calendar",
      "माझे कॅलेंडर दाखवा",
      "माझं कॅलेंडर दाखवा",
      "कॅलेंडर उघडा",
      "कॅलेंडर दाखवा",
      "माझी दिनदर्शिका दाखवा",
      "majhe calendar dakhva",
      "calendar ughda",
      "मेरा कैलेंडर दिखाओ",
      "मेरा कैलेंडर खोलो",
      "कैलेंडर दिखाओ",
      "कैलेंडर खोलो",
      "mera calendar dikhao",
      "mera calendar kholo",
    ],
  },
  {
    id: "chat",
    route: "chat",
    type: "navigate",
    label: "Open Teams Chat",
    sensitive: false,
    roles: ALL_ROLES,
    phrases: [
      "open teams chat",
      "open team chat",
      "open chat",
      "show teams chat",
      "teams chat",
      "टीम्स चॅट उघडा",
      "टीम्स चॅट दाखवा",
      "चॅट उघडा",
      "चॅट दाखवा",
      "teams chat ughda",
      "chat ughda",
      "टीम्स चैट खोलो",
      "टीम्स चैट दिखाओ",
      "चैट खोलो",
      "चैट दिखाओ",
      "teams chat kholo",
      "chat kholo",
    ],
  },
  {
    id: "inbox",
    route: "inbox",
    type: "navigate",
    label: "Open approvals",
    // Approvals can contain sensitive HR/finance decisions: require confirmation.
    sensitive: true,
    roles: ALL_ROLES,
    phrases: [
      "open approvals",
      "show approvals",
      "go to approvals",
      "open my approvals",
      "approvals",
      "मंजुऱ्या उघडा",
      "मंजुऱ्या दाखवा",
      "मंजुरी उघडा",
      "मंजुरी दाखवा",
      "manjurya ughda",
      "manzuri ughda",
      "मंजूरियां खोलो",
      "मंजूरियां दिखाओ",
      "मंजूरी खोलो",
      "स्वीकृतियां दिखाओ",
      "स्वीकृति खोलो",
      "manzuriyan kholo",
      "manzuri kholo",
    ],
  },
  {
    id: "calculator",
    route: "calculator",
    type: "system",
    label: "Open Calculator",
    sensitive: false,
    roles: ALL_ROLES,
    phrases: [
      "open calculator",
      "launch calculator",
      "start calculator",
      "calculator",
      "कॅल्क्युलेटर उघडा",
      "कॅल्क्युलेटर सुरू करा",
      "कॅल्क्युलेटर",
      "calculator ughda",
      "कैलकुलेटर खोलो",
      "कैलकुलेटर चालू करो",
      "कैलकुलेटर",
      "calculator kholo",
    ],
  },
]);

function normalizeText(value) {
  return String(value || "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[।.,!?;:'"’`~()[\]{}]+/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
}

const PHRASE_INDEX = new Map();
for (const cmd of CEOS_COMMANDS) {
  for (const phrase of cmd.phrases) {
    PHRASE_INDEX.set(normalizeText(phrase), cmd);
  }
}

function matchCeosCommand(transcript, role) {
  const normalized = normalizeText(transcript);
  if (!normalized) {
    return { matched: false, reason: "empty", transcript: String(transcript || "") };
  }
  const cmd = PHRASE_INDEX.get(normalized);
  if (!cmd) {
    return {
      matched: false,
      reason: "unsupported",
      normalized,
      transcript: String(transcript || ""),
    };
  }
  if (role && !cmd.roles.includes(role)) {
    return {
      matched: false,
      reason: "role_denied",
      commandId: cmd.id,
      role,
    };
  }
  return {
    matched: true,
    commandId: cmd.id,
    route: cmd.route,
    type: cmd.type,
    label: cmd.label,
    sensitive: cmd.sensitive,
    requiresConfirmation: cmd.sensitive,
    normalized,
  };
}

function isLoopbackUrl(urlString) {
  try {
    const parsed = new URL(urlString);
    return parsed.protocol === "http:" && parsed.hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

async function sendCeosAction(endpointUrl, token, action, { confirmed = false, role = "", request = fetch } = {}) {
  if (!isLoopbackUrl(endpointUrl)) {
    throw Error("Refused non-loopback CEOS IPC endpoint");
  }
  if (!token || String(token).length < 16) {
    throw Error("Missing or invalid CEOS IPC token");
  }
  const match = action && action.matched ? action : matchCeosCommand(action, role);
  if (!match.matched) {
    return { ok: false, reason: match.reason };
  }
  if (match.requiresConfirmation && !confirmed) {
    return { ok: false, reason: "confirmation_required", action: match };
  }
  const res = await request(endpointUrl, {
    method: "POST",
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify({
      commandId: match.commandId,
      route: match.route,
      role,
      confirmed: Boolean(confirmed),
    }),
  });
  if (!res.ok) {
    return { ok: false, reason: "ipc_rejected", status: res.status };
  }
  return { ok: true, action: match, result: await res.json().catch(() => ({})) };
}

module.exports = {
  ALL_ROLES,
  CEOS_COMMANDS,
  normalizeText,
  matchCeosCommand,
  isLoopbackUrl,
  sendCeosAction,
};
