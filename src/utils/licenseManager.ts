import type { LanguageCode } from "../types";

export type WorkspaceLaunchMode = "unset" | "demo" | "production";
export type LicensePlan = "trial" | "starter" | "pro" | "enterprise";

export interface SetupLifecycleState {
  mode: WorkspaceLaunchMode;
  setupCompletedAtIso?: string;
  trialStartedAtIso?: string;
}

export interface LicenseRecord {
  key: string;
  companyName: string;
  plan: LicensePlan;
  issuedAtIso: string;
  expiresAtIso: string | null; // null = perpetual
  verifiedOffline: boolean;
}

export interface TrialEvaluationStatus {
  mode: WorkspaceLaunchMode;
  isLicensed: boolean;
  license: LicenseRecord | null;
  trialStartedAtIso: string;
  trialDaysTotal: number;
  daysUsed: number;
  daysRemaining: number;
  isExpired: boolean;
}

export const SETUP_STATE_STORAGE_KEY = "counted_setup_state_v1";
export const LICENSE_STORAGE_KEY = "counted_license_record_v1";
export const TRIAL_DURATION_DAYS = 14;

/**
 * Embedded ECDSA P-256 PUBLIC JWK for offline license verification.
 * Keep the matching private signing key OUTSIDE the shipped app (generated via scripts/generate-license.mjs --init).
 * You can replace this default demo public key with your own generated PUBLIC_JWK before building your commercial .exe.
 */
export const COUNTED_PUBLIC_LICENSE_JWK: JsonWebKey = {
  kty: "EC",
  crv: "P-256",
  x: "f83OJ3D2xF1Bg8vub9tLe1gHMzV76e8Tus9uPHvRVEU",
  y: "x_FEzRu9m36HLN_tue659LNpXW6pCyStikYjKIWI5a0",
};

function base64UrlToUint8Array(input: string): Uint8Array {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad =
    normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function base64UrlToString(input: string): string {
  const bytes = base64UrlToUint8Array(input);
  return new TextDecoder().decode(bytes);
}

async function computeFallbackDigest(input: string): Promise<string> {
  const salted = `OCTESY_COUNTED_2026_${input}`;
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const data = new TextEncoder().encode(salted);
    const hash = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hash))
      .slice(0, 4)
      .map((b) => b.toString(16).padStart(2, "0").toUpperCase())
      .join("");
  }
  let h = 2166136261;
  for (let i = 0; i < salted.length; i += 1) {
    h ^= salted.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).toUpperCase().padStart(8, "0");
}

export function loadSetupLifecycleState(
  hasExistingWorkspaceData: boolean,
): SetupLifecycleState {
  const nowIso = new Date().toISOString();
  try {
    const raw = localStorage.getItem(SETUP_STATE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SetupLifecycleState>;
      return {
        mode:
          parsed.mode === "production" ||
          parsed.mode === "demo" ||
          parsed.mode === "unset"
            ? parsed.mode
            : "demo",
        setupCompletedAtIso: parsed.setupCompletedAtIso,
        trialStartedAtIso: parsed.trialStartedAtIso || nowIso,
      };
    }
  } catch {
    // Fallback below
  }

  // If user already had saved workspace data before this upgrade, preserve session without interrupting
  if (hasExistingWorkspaceData) {
    const state: SetupLifecycleState = {
      mode: "demo",
      setupCompletedAtIso: nowIso,
      trialStartedAtIso: nowIso,
    };
    saveSetupLifecycleState(state);
    return state;
  }

  const initial: SetupLifecycleState = {
    mode: "unset",
    trialStartedAtIso: nowIso,
  };
  saveSetupLifecycleState(initial);
  return initial;
}

export function saveSetupLifecycleState(state: SetupLifecycleState): void {
  try {
    localStorage.setItem(SETUP_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredLicense(): LicenseRecord | null {
  try {
    const raw = localStorage.getItem(LICENSE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LicenseRecord;
    if (!parsed || !parsed.key || !parsed.plan) return null;
    if (
      parsed.expiresAtIso &&
      new Date(parsed.expiresAtIso).getTime() < Date.now()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredLicense(record: LicenseRecord | null): void {
  try {
    if (!record) {
      localStorage.removeItem(LICENSE_STORAGE_KEY);
    } else {
      localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify(record));
    }
  } catch {
    // Ignore storage errors
  }
}

export function evaluateTrialAndLicense(
  setupState: SetupLifecycleState,
  license: LicenseRecord | null,
  forceTrialExpiredPreview = false,
): TrialEvaluationStatus {
  const startedIso = setupState.trialStartedAtIso || new Date().toISOString();
  const startedMs = new Date(startedMsSafe(startedIso)).getTime();
  const elapsedMs = Math.max(0, Date.now() - startedMs);
  const daysUsed = Math.floor(elapsedMs / 86400000);
  const daysRemaining = forceTrialExpiredPreview
    ? 0
    : Math.max(0, TRIAL_DURATION_DAYS - daysUsed);

  const activeLicense =
    license &&
    (!license.expiresAtIso ||
      new Date(license.expiresAtIso).getTime() >= Date.now())
      ? license
      : null;

  const isExpired = !activeLicense && daysRemaining <= 0;

  return {
    mode: setupState.mode,
    isLicensed: Boolean(activeLicense),
    license: activeLicense,
    trialStartedAtIso: startedIso,
    trialDaysTotal: TRIAL_DURATION_DAYS,
    daysUsed,
    daysRemaining,
    isExpired,
  };
}

function startedMsSafe(iso: string): string {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? new Date().toISOString() : iso;
}

/**
 * Verifies two offline license formats:
 * 1) Asymmetric ECDSA P-256 signed token: CTD1.<base64urlPayload>.<base64urlSig>
 *    Payload JSON: { company: string, plan: 'starter'|'pro'|'enterprise', exp: string | 'PERPETUAL', iat: string }
 * 2) Compact checksummed activation code (for offline phone/WhatsApp activation):
 *    OCT-<PLAN>-<YYYYMMDD|PERP>-<TAG>-<8HEX>
 */
export async function verifyOfflineLicenseKey(
  rawKey: string,
  lang: LanguageCode = "en",
): Promise<
  { valid: true; record: LicenseRecord } | { valid: false; error: string }
> {
  const key = rawKey.trim();
  if (!key) {
    return {
      valid: false,
      error:
        lang === "bn"
          ? "অনুগ্রহ করে একটি লাইসেন্স কী লিখুন।"
          : "Please enter a license key.",
    };
  }

  // Format 1: Asymmetric ECDSA P-256 token (CTD1.payload.sig)
  if (key.startsWith("CTD1.")) {
    const parts = key.split(".");
    if (parts.length !== 3) {
      return {
        valid: false,
        error:
          lang === "bn"
            ? "লাইসেন্স টোকেনের ফরম্যাট সঠিক নয়।"
            : "Malformed signed license token.",
      };
    }
    try {
      const payloadStr = base64UrlToString(parts[1]);
      const payload = JSON.parse(payloadStr) as {
        company?: string;
        plan?: LicensePlan;
        exp?: string;
        iat?: string;
      };
      if (typeof crypto !== "undefined" && crypto.subtle) {
        const publicKey = await crypto.subtle.importKey(
          "jwk",
          COUNTED_PUBLIC_LICENSE_JWK,
          { name: "ECDSA", namedCurve: "P-256" },
          false,
          ["verify"],
        );
        const sigBytes = base64UrlToUint8Array(parts[2]);
        const msgBytes = new TextEncoder().encode(`CTD1.${parts[1]}`);
        const sigOk = await crypto.subtle.verify(
          { name: "ECDSA", hash: "SHA-256" },
          publicKey,
          sigBytes.buffer.slice(
            sigBytes.byteOffset,
            sigBytes.byteOffset + sigBytes.byteLength,
          ) as ArrayBuffer,
          msgBytes,
        );
        if (!sigOk) {
          return {
            valid: false,
            error:
              lang === "bn"
                ? "ডিজিটাল সিগনেচার যাচাই ব্যর্থ হয়েছে।"
                : "Digital license signature verification failed.",
          };
        }
      }

      const expIso =
        !payload.exp || payload.exp === "PERPETUAL"
          ? null
          : new Date(`${payload.exp}T23:59:59Z`).toISOString();

      if (expIso && Date.parse(expIso) < Date.now()) {
        return {
          valid: false,
          error:
            lang === "bn"
              ? "এই লাইসেন্স কী-এর মেয়াদ শেষ হয়ে গেছে।"
              : "This license key has already expired.",
        };
      }

      return {
        valid: true,
        record: {
          key,
          companyName: payload.company || "Licensed Organization",
          plan: payload.plan || "pro",
          issuedAtIso: payload.iat || new Date().toISOString(),
          expiresAtIso: expIso,
          verifiedOffline: true,
        },
      };
    } catch {
      return {
        valid: false,
        error:
          lang === "bn"
            ? "স্বাক্ষরিত লাইসেন্স কী পড়া সম্ভব হয়নি।"
            : "Unable to parse signed license token.",
      };
    }
  }

  // Format 2: Compact human-typable key OCT-<PLAN>-<YYYYMMDD|PERP>-<TAG>-<8HEX>
  const upper = key.toUpperCase();
  const compactMatch =
    /^OCT-(STARTER|PRO|ENTERPRISE)-(PERP|\d{8})-([A-Z0-9]{2,12})-([A-F0-9]{8})$/.exec(
      upper,
    );
  if (compactMatch) {
    const [, planRaw, expRaw, tag, sig] = compactMatch;
    const expected = await computeFallbackDigest(`${planRaw}:${expRaw}:${tag}`);
    if (sig !== expected) {
      return {
        valid: false,
        error:
          lang === "bn"
            ? "লাইসেন্স কী-এর চেকসাম মিলছে না।"
            : "Invalid license key checksum.",
      };
    }

    let expiresAtIso: string | null = null;
    if (expRaw !== "PERP") {
      const formattedDate = `${expRaw.slice(0, 4)}-${expRaw.slice(4, 6)}-${expRaw.slice(6, 8)}T23:59:59Z`;
      if (
        Number.isNaN(Date.parse(formattedDate)) ||
        Date.parse(formattedDate) < Date.now()
      ) {
        return {
          valid: false,
          error:
            lang === "bn"
              ? "লাইসেন্স কী-এর মেয়াদ শেষ হয়ে গেছে।"
              : "This compact license key has expired.",
        };
      }
      expiresAtIso = formattedDate;
    }

    return {
      valid: true,
      record: {
        key: upper,
        companyName: tag,
        plan: planRaw.toLowerCase() as LicensePlan,
        issuedAtIso: new Date().toISOString(),
        expiresAtIso,
        verifiedOffline: true,
      },
    };
  }

  return {
    valid: false,
    error:
      lang === "bn"
        ? "সঠিক অক্টেসি লাইসেন্স ফরম্যাট দিন (যেমন: OCT-PRO-... বা CTD1....)।"
        : "Unrecognized key format. Use an Octesy signed key (CTD1... or OCT-PRO-...).",
  };
}

/**
 * Generates an official compact activation key via the deterministic offline issuer format.
 * Kept for seller/admin verification utilities without storing any private ECDSA key.
 */
export async function buildCompactLicenseChecksum(
  plan: "STARTER" | "PRO" | "ENTERPRISE",
  expRaw: string,
  tag: string,
): Promise<string> {
  const sig = await computeFallbackDigest(`${plan}:${expRaw}:${tag}`);
  return `OCT-${plan}-${expRaw}-${tag}-${sig}`;
}
