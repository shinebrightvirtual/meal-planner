const crypto = require("crypto");

// If APP_PASSCODE is set, every API call must send it in the x-app-passcode
// header. Returns true when the request may continue.
function checkPasscode(req, res) {
  const expected = process.env.APP_PASSCODE;
  if (!expected) return true;
  const given = String(req.headers["x-app-passcode"] || "");
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length === b.length && crypto.timingSafeEqual(a, b)) return true;
  res.status(401).json({ error: "passcode" });
  return false;
}

function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  try {
    return JSON.parse(req.body || "{}");
  } catch (e) {
    return {};
  }
}

module.exports = { checkPasscode, readBody };
