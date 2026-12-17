import type { LlmProvider } from "./types";

const SESSION_KEY = "orriv_keys_session_v1";
const VAULT_KEY = "orriv_keys_vault_v1";
const LEGACY_KEYS_KEY = "openbolt_keys_v1";
const REMEMBER_PREF_KEY = "orriv_remember_keys_v1";

async function getVaultCryptoKey(): Promise<CryptoKey> {
  const seed = new TextEncoder().encode(
    `${window.location.origin}::orriv-browser-vault-v1`
  );
  const hash = await window.crypto.subtle.digest("SHA-256", seed);
  return window.crypto.subtle.importKey(
    "raw",
    hash,
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"]
  );
}

const TWO_DAYS_MS = 48 * 60 * 60 * 1000;

export function getRememberKeysPref(): boolean {
  try {
    return localStorage.getItem(REMEMBER_PREF_KEY) !== "0";
  } catch {
    return true;
  }
}

export type VaultKeyName =
  | LlmProvider
  | "unsplash"
  | "pexels"
  | "supabaseUrl"
  | "supabaseAnonKey"
  | "vercel"
  | "github";

export async function saveKeysToVault(
  keys: Partial<Record<VaultKeyName, string>>,
  rememberEncrypted: boolean
): Promise<void> {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(keys));
    localStorage.setItem(REMEMBER_PREF_KEY, rememberEncrypted ? "1" : "0");
    localStorage.removeItem(LEGACY_KEYS_KEY);

    if (!rememberEncrypted) {
      localStorage.removeItem(VAULT_KEY);
      return;
    }

    if (window.crypto?.subtle) {
      const cryptoKey = await getVaultCryptoKey();
      const iv = window.crypto.getRandomValues(new Uint8Array(12));
      const encoded = new TextEncoder().encode(JSON.stringify(keys));
      const cipher = await window.crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        cryptoKey,
        encoded
      );
      const payload = {
        iv: Array.from(iv),
        data: Array.from(new Uint8Array(cipher)),
        expiresAt: Date.now() + TWO_DAYS_MS,
      };
      localStorage.setItem(VAULT_KEY, JSON.stringify(payload));
    }
  } catch {
    // non-fatal storage error
  }
}

export async function loadKeysFromVault(): Promise<
  Partial<Record<VaultKeyName, string>>
> {
  try {
    const sess = sessionStorage.getItem(SESSION_KEY);
    if (sess) {
      return JSON.parse(sess) as Partial<Record<LlmProvider, string>>;
    }

    const vaultRaw = localStorage.getItem(VAULT_KEY);
    if (vaultRaw && window.crypto?.subtle) {
      const parsed = JSON.parse(vaultRaw) as {
        iv: number[];
        data: number[];
        expiresAt?: number;
      };
      if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
        localStorage.removeItem(VAULT_KEY);
        return {};
      }
      const cryptoKey = await getVaultCryptoKey();
      const plainBuf = await window.crypto.subtle.decrypt(
        { name: "AES-GCM", iv: new Uint8Array(parsed.iv) },
        cryptoKey,
        new Uint8Array(parsed.data)
      );
      const decoded = new TextDecoder().decode(plainBuf);
      const keys = JSON.parse(decoded) as Partial<Record<LlmProvider, string>>;
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(keys));
      return keys;
    }

    // Migrate legacy plaintext key if present
    const legacyRaw = localStorage.getItem(LEGACY_KEYS_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as Partial<Record<LlmProvider, string>>;
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(legacy));
      return legacy;
    }
  } catch {
    // ignore corrupted vault
  }
  return {};
}
