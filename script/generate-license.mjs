#!/usr/bin/env node
/**
 * Octesy Counted — Offline License Key Generator (Seller Tool)
 *
 * Usage:
 *   1. Compact offline-verifiable key (works instantly with zero private key setup):
 *      node scripts/generate-license.mjs --compact --company APEX --plan pro --days 365
 *
 *   2. Full asymmetric ECDSA P-256 signed token (recommended for commercial .exe releases):
 *      node scripts/generate-license.mjs --init-keys
 *      node scripts/generate-license.mjs --sign --company "Apex Apparel Ltd." --plan pro --days 365
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const hasFlag = (name) => args.includes(name);
const getArg = (name, fallback = "") => {
  const idx = args.indexOf(name);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
};

const KEYFILE_PATH = path.resolve(
  process.cwd(),
  ".counted-license-keys.local.json",
);

if (hasFlag("--init-keys")) {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("ec", {
    namedCurve: "P-256",
  });
  const publicJwk = publicKey.export({ format: "jwk" });
  const privateJwk = privateKey.export({ format: "jwk" });
  fs.writeFileSync(
    KEYFILE_PATH,
    JSON.stringify({ publicJwk, privateJwk }, null, 2),
  );
  console.log("\nGenerated ECDSA P-256 license keypair ->", KEYFILE_PATH);
  console.log(
    "KEEP .counted-license-keys.local.json PRIVATE (do NOT commit to GitHub).\n",
  );
  console.log(
    "Paste this PUBLIC JWK into src/utils/licenseManager.ts (COUNTED_PUBLIC_LICENSE_JWK):\n",
  );
  console.log(JSON.stringify(publicJwk, null, 2));
  process.exit(0);
}

const company = getArg("--company", "OCTESY");
const plan = getArg("--plan", "pro").toLowerCase();
const days = Number(getArg("--days", "365"));
const expDate =
  days <= 0
    ? "PERPETUAL"
    : new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

if (hasFlag("--sign")) {
  if (!fs.existsSync(KEYFILE_PATH)) {
    console.error(
      "Missing .counted-license-keys.local.json. Run: node scripts/generate-license.mjs --init-keys",
    );
    process.exit(1);
  }
  const { privateJwk } = JSON.parse(fs.readFileSync(KEYFILE_PATH, "utf8"));
  const privateKey = crypto.createPrivateKey({
    key: privateJwk,
    format: "jwk",
  });

  const payloadObj = {
    company,
    plan,
    exp: expDate,
    iat: new Date().toISOString(),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), "utf8").toString(
    "base64url",
  );
  const message = `CTD1.${payloadB64}`;
  const sig = crypto.sign("sha256", Buffer.from(message, "utf8"), {
    key: privateKey,
    dsaEncoding: "ieee-p1363",
  });
  const token = `${message}.${sig.toString("base64url")}`;
  console.log("\nSigned Counted License Token:\n");
  console.log(token);
  console.log("\nDetails:", payloadObj);
  process.exit(0);
}

// Compact deterministic code matching buildCompactLicenseChecksum in src/utils/licenseManager.ts
const cleanTag =
  company
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 10) || "CLIENT";
const cleanPlan = ["STARTER", "PRO", "ENTERPRISE"].includes(plan.toUpperCase())
  ? plan.toUpperCase()
  : "PRO";
const expCompact = expDate === "PERPETUAL" ? "PERP" : expDate.replace(/-/g, "");
const digest = crypto
  .createHash("sha256")
  .update(`OCTESY_COUNTED_2026_${cleanPlan}:${expCompact}:${cleanTag}`)
  .digest("hex")
  .slice(0, 8)
  .toUpperCase();

console.log("\nCompact Counted Activation Key:\n");
console.log(`OCT-${cleanPlan}-${expCompact}-${cleanTag}-${digest}`);
console.log(
  "\nCompany Tag:",
  cleanTag,
  "| Plan:",
  cleanPlan,
  "| Expires:",
  expDate,
);
