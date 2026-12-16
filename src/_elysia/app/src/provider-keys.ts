/** Stores operator-managed provider API keys for the dashboard server. */

import { chmod, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { isIncludedIn } from 'remeda';
import type { UnknownRecord } from 'type-fest';
import type { FarmBenchSettings } from './benchmark.ts';
import type { ProviderKeysView, ProviderKeyView } from './protocol.ts';

// @lat: [[operator-dashboard#Operator dashboard#Provider configuration#Provider keys]]
/** Providers whose credentials can be managed from the dashboard. */
export const PROVIDER_KEY_IDS = ['openrouter', 'opencode'] as const;

/** One provider whose API key is stored by the dashboard server. */
export type ProviderKeyId = (typeof PROVIDER_KEY_IDS)[number];

/** Credential source reported to the browser; never the credential itself. */
export type ProviderKeySource = 'environment' | 'dashboard';

const ENV_BY_PROVIDER: Record<ProviderKeyId, string> = {
  openrouter: 'OPENROUTER_API_KEY',
  opencode: 'OPENCODE_API_KEY',
};

const SETTINGS_FIELD_BY_PROVIDER = {
  openrouter: 'openRouterApiKey',
  opencode: 'opencodeApiKey',
} as const;

const KEY_FILE_NAME = 'provider-keys.json';
const KEY_FILE_VERSION = 1;
const MAX_KEY_LENGTH = 4_096;

interface PersistedProviderKeys {
  readonly version: typeof KEY_FILE_VERSION;
  readonly keys: Partial<Record<ProviderKeyId, string>>;
  readonly removed: readonly ProviderKeyId[];
}

interface StoredProviderKey {
  readonly value: string;
  readonly source: ProviderKeySource;
}

/** True when the value names a provider whose key can be stored here. */
export function isProviderKeyId(value: string): value is ProviderKeyId {
  return isIncludedIn(value, PROVIDER_KEY_IDS);
}

/** Mask that keeps only the last four characters for recognition. */
export function maskProviderKey(key: string): string {
  return key.length > 4 ? `****${key.slice(-4)}` : '****';
}

/** Rejects empty, padded, overlong, or multi-line credentials. */
function normalizeProviderKey(value: string): string {
  if (value.length === 0) {
    throw new TypeError('Provider key must not be empty');
  }
  if (value.trim() !== value) {
    throw new TypeError('Provider key must not contain surrounding whitespace');
  }
  if (value.length > MAX_KEY_LENGTH) {
    throw new RangeError(
      `Provider key must be at most ${MAX_KEY_LENGTH} characters`,
    );
  }
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;
    if (code < 0x20 || code === 0x7f) {
      throw new TypeError('Provider key must be a single printable line');
    }
  }
  return value;
}

function invalidKeyFile(filePath: string): TypeError {
  return new TypeError(`Invalid provider key file: ${filePath}`);
}

function parsePersisted(
  value: unknown,
  filePath: string,
): PersistedProviderKeys {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw invalidKeyFile(filePath);
  }
  const record = value as UnknownRecord;
  if (record['version'] !== KEY_FILE_VERSION) throw invalidKeyFile(filePath);
  const rawKeys = record['keys'];
  if (
    typeof rawKeys !== 'object' ||
    rawKeys === null ||
    Array.isArray(rawKeys)
  ) {
    throw invalidKeyFile(filePath);
  }
  const keys: Partial<Record<ProviderKeyId, string>> = {};
  for (const [id, entry] of Object.entries(rawKeys)) {
    if (!isProviderKeyId(id) || typeof entry !== 'string') {
      throw invalidKeyFile(filePath);
    }
    try {
      normalizeProviderKey(entry);
    } catch {
      throw invalidKeyFile(filePath);
    }
    keys[id] = entry;
  }
  const rawRemoved = record['removed'] ?? [];
  if (!Array.isArray(rawRemoved)) throw invalidKeyFile(filePath);
  const removed: ProviderKeyId[] = [];
  for (const entry of rawRemoved) {
    if (typeof entry !== 'string' || !isProviderKeyId(entry)) {
      throw invalidKeyFile(filePath);
    }
    removed.push(entry);
  }
  for (const field of Object.keys(record)) {
    if (!['version', 'keys', 'removed'].includes(field)) {
      throw invalidKeyFile(filePath);
    }
  }
  return { version: KEY_FILE_VERSION, keys, removed };
}

/**
 * Runtime credential store for the operator dashboard.
 *
 * Environment variables seed the store at startup, dashboard edits are
 * persisted to `provider-keys.json` in the data directory with owner-only
 * permissions, and deletions are remembered so a stale environment variable
 * cannot silently restore a removed key.
 */
export class ProviderKeyStore {
  private readonly filePath: string;
  private readonly values = new Map<ProviderKeyId, StoredProviderKey>();
  private readonly removed = new Set<ProviderKeyId>();
  private readonly secretValues: string[] = [];
  private revisionCount = 0;

  private constructor(dataDir: string) {
    this.filePath = join(dataDir, KEY_FILE_NAME);
  }

  /** Loads persisted keys over environment-provided defaults. */
  static async open(
    dataDir: string,
    env: Readonly<Record<string, string | undefined>> = process.env,
  ): Promise<ProviderKeyStore> {
    const store = new ProviderKeyStore(dataDir);
    const persisted = await store.readPersisted();
    for (const id of persisted?.removed ?? []) store.removed.add(id);
    for (const id of PROVIDER_KEY_IDS) {
      const stored = persisted?.keys[id];
      if (stored !== undefined) {
        store.remember(id, stored, 'dashboard');
        continue;
      }
      if (store.removed.has(id)) continue;
      const fromEnvironment = env[ENV_BY_PROVIDER[id]];
      if (fromEnvironment === undefined) continue;
      try {
        normalizeProviderKey(fromEnvironment);
      } catch (error) {
        const reason =
          error instanceof Error ? error.message : 'invalid provider key';
        throw new TypeError(`${ENV_BY_PROVIDER[id]}: ${reason}`);
      }
      store.remember(id, fromEnvironment, 'environment');
    }
    return store;
  }

  /** Current key for one provider, when configured. */
  get(id: ProviderKeyId): string | undefined {
    return this.values.get(id)?.value;
  }

  /** Browser-safe projection: configured state, mask, and source only. */
  view(id: ProviderKeyId): ProviderKeyView {
    const entry = this.values.get(id);
    if (entry === undefined) {
      return { configured: false, masked: null, source: null };
    }
    return {
      configured: true,
      masked: maskProviderKey(entry.value),
      source: entry.source,
    };
  }

  /** Browser-safe projection for every managed provider. */
  views(): ProviderKeysView {
    return {
      openrouter: this.view('openrouter'),
      opencode: this.view('opencode'),
    };
  }

  /** Live secret list for log redaction; later keys are included too. */
  secrets(): readonly string[] {
    return this.secretValues;
  }

  /** Monotonic counter for caches that depend on the current credentials. */
  revision(): number {
    return this.revisionCount;
  }

  /** Copies an environment with current keys applied or removed. */
  applyToEnvironment(
    source: Readonly<Record<string, string | undefined>>,
  ): Record<string, string | undefined> {
    const env = { ...source };
    for (const id of PROVIDER_KEY_IDS) {
      const key = this.get(id);
      if (key === undefined) delete env[ENV_BY_PROVIDER[id]];
      else env[ENV_BY_PROVIDER[id]] = key;
    }
    return env;
  }

  /** Settings carrying the current keys instead of the startup environment. */
  settingsFor(settings: FarmBenchSettings): FarmBenchSettings {
    const next = { ...settings } as {
      -readonly [Field in keyof FarmBenchSettings]: FarmBenchSettings[Field];
    };
    for (const id of PROVIDER_KEY_IDS) {
      const field = SETTINGS_FIELD_BY_PROVIDER[id];
      const key = this.get(id);
      if (key === undefined) delete next[field];
      else next[field] = key;
    }
    return next;
  }

  /** Saves a dashboard-managed key, overriding any environment value. */
  async set(id: ProviderKeyId, rawKey: string): Promise<void> {
    const key = normalizeProviderKey(rawKey);
    this.values.set(id, { value: key, source: 'dashboard' });
    this.removed.delete(id);
    this.revisionCount += 1;
    if (!this.secretValues.includes(key)) this.secretValues.push(key);
    await this.persist();
  }

  /** Deletes a key and remembers it so the environment cannot restore it. */
  async remove(id: ProviderKeyId): Promise<void> {
    this.values.delete(id);
    this.removed.add(id);
    this.revisionCount += 1;
    await this.persist();
  }

  private remember(
    id: ProviderKeyId,
    value: string,
    source: ProviderKeySource,
  ): void {
    this.values.set(id, { value, source });
    if (!this.secretValues.includes(value)) this.secretValues.push(value);
  }

  private async readPersisted(): Promise<PersistedProviderKeys | undefined> {
    let text: string;
    try {
      text = await readFile(this.filePath, 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
      throw error;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw invalidKeyFile(this.filePath);
    }
    return parsePersisted(parsed, this.filePath);
  }

  private async persist(): Promise<void> {
    const keys: Partial<Record<ProviderKeyId, string>> = {};
    for (const id of PROVIDER_KEY_IDS) {
      const entry = this.values.get(id);
      if (entry?.source === 'dashboard') keys[id] = entry.value;
    }
    const payload: PersistedProviderKeys = {
      version: KEY_FILE_VERSION,
      keys,
      removed: [...this.removed].sort(),
    };
    await mkdir(dirname(this.filePath), { recursive: true });
    const temporary = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    await writeFile(temporary, `${JSON.stringify(payload, null, 2)}\n`, {
      mode: 0o600,
    });
    await rename(temporary, this.filePath);
    try {
      await chmod(this.filePath, 0o600);
    } catch {
      // Windows ignores POSIX file modes.
    }
  }
}
