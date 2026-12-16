/** Persists operator-editable server connection settings for the dashboard. */

import { chmod, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { UnknownRecord } from 'type-fest';
import type { FarmBenchSettings } from './benchmark.ts';
import type { ServerSettingsView } from './protocol.ts';

// @lat: [[operator-dashboard#Operator dashboard#Provider configuration#Ollama settings]]
/** Where the current Ollama value came from. */
export type ServerSettingSource = 'environment' | 'dashboard' | 'default';

const SETTINGS_FILE_NAME = 'server-settings.json';
const SETTINGS_FILE_VERSION = 1;
const MAX_BASE_URL_LENGTH = 2_048;
const MAX_CONTEXT_TOKENS = 1_000_000;

interface PersistedServerSettings {
  readonly version: typeof SETTINGS_FILE_VERSION;
  readonly settings: {
    readonly ollamaBaseUrl?: string;
    readonly ollamaContextTokens?: number;
  };
}

interface ServerSettingsOverrides {
  readonly ollamaBaseUrl?: string;
  readonly ollamaContextTokens?: number;
}

interface ServerSettingsEnvironment {
  readonly ollamaBaseUrl: boolean;
  readonly ollamaContextTokens: boolean;
}

/** Rejects empty, overlong, or non-HTTP(S) endpoints with credentials. */
export function normalizeServerBaseUrl(value: string): string {
  const message =
    'Ollama base URL must be an absolute HTTP(S) URL without credentials, query, or fragment';
  if (value.length === 0 || value.length > MAX_BASE_URL_LENGTH) {
    throw new TypeError(message);
  }
  if (value.trim() !== value) {
    throw new TypeError(
      'Ollama base URL must not contain surrounding whitespace',
    );
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new TypeError(message);
  }
  if (
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    url.username.length > 0 ||
    url.password.length > 0 ||
    url.search.length > 0 ||
    url.hash.length > 0
  ) {
    throw new TypeError(message);
  }
  return url.href.endsWith('/') ? url.href.slice(0, -1) : url.href;
}

/** Accepts a positive whole token count Ollama can use as `num_ctx`. */
export function normalizeOllamaContextTokens(value: number): number {
  if (!Number.isSafeInteger(value) || value < 1 || value > MAX_CONTEXT_TOKENS) {
    throw new RangeError(
      `Ollama context length must be an integer between 1 and ${MAX_CONTEXT_TOKENS}`,
    );
  }
  return value;
}

function invalidSettingsFile(filePath: string): TypeError {
  return new TypeError(`Invalid server settings file: ${filePath}`);
}

function parsePersisted(
  value: unknown,
  filePath: string,
): ServerSettingsOverrides {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw invalidSettingsFile(filePath);
  }
  const record = value as UnknownRecord;
  if (record['version'] !== SETTINGS_FILE_VERSION) {
    throw invalidSettingsFile(filePath);
  }
  const rawSettings = record['settings'];
  if (
    typeof rawSettings !== 'object' ||
    rawSettings === null ||
    Array.isArray(rawSettings)
  ) {
    throw invalidSettingsFile(filePath);
  }
  const settings = rawSettings as UnknownRecord;
  for (const field of Object.keys(record)) {
    if (field !== 'version' && field !== 'settings') {
      throw invalidSettingsFile(filePath);
    }
  }
  for (const field of Object.keys(settings)) {
    if (field !== 'ollamaBaseUrl' && field !== 'ollamaContextTokens') {
      throw invalidSettingsFile(filePath);
    }
  }
  const overrides: {
    ollamaBaseUrl?: string;
    ollamaContextTokens?: number;
  } = {};
  const rawBaseUrl = settings['ollamaBaseUrl'];
  if (rawBaseUrl !== undefined) {
    if (typeof rawBaseUrl !== 'string') throw invalidSettingsFile(filePath);
    try {
      overrides.ollamaBaseUrl = normalizeServerBaseUrl(rawBaseUrl);
    } catch {
      throw invalidSettingsFile(filePath);
    }
  }
  const rawContextTokens = settings['ollamaContextTokens'];
  if (rawContextTokens !== undefined) {
    if (typeof rawContextTokens !== 'number') {
      throw invalidSettingsFile(filePath);
    }
    try {
      overrides.ollamaContextTokens =
        normalizeOllamaContextTokens(rawContextTokens);
    } catch {
      throw invalidSettingsFile(filePath);
    }
  }
  return overrides;
}

/**
 * Dashboard-managed overrides for server connection settings.
 *
 * The environment (or the built-in default) stays the base value; dashboard
 * edits are persisted to `server-settings.json` in the data directory with
 * owner-only permissions so a restart keeps them. Resetting removes the
 * overrides instead of shadowing the environment.
 */
export class ServerSettingsStore {
  private readonly filePath: string;
  private readonly base: FarmBenchSettings;
  private readonly environment: ServerSettingsEnvironment;
  private overrides: ServerSettingsOverrides;

  private constructor(
    filePath: string,
    base: FarmBenchSettings,
    environment: ServerSettingsEnvironment,
    overrides: ServerSettingsOverrides,
  ) {
    this.filePath = filePath;
    this.base = base;
    this.environment = environment;
    this.overrides = overrides;
  }

  /** Loads persisted overrides over the settings resolved at startup. */
  static async open(
    dataDir: string,
    base: FarmBenchSettings,
    env: Readonly<Record<string, string | undefined>> = process.env,
  ): Promise<ServerSettingsStore> {
    const filePath = join(dataDir, SETTINGS_FILE_NAME);
    const overrides = await readPersisted(filePath);
    return new ServerSettingsStore(
      filePath,
      base,
      {
        ollamaBaseUrl: env['FARMBENCH_OLLAMA_BASE_URL'] !== undefined,
        ollamaContextTokens:
          env['FARMBENCH_OLLAMA_CONTEXT_TOKENS'] !== undefined,
      },
      overrides,
    );
  }

  /** Settings with dashboard overrides applied; unchanged entries keep base. */
  current(): FarmBenchSettings {
    const { ollamaBaseUrl, ollamaContextTokens } = this.overrides;
    if (ollamaBaseUrl === undefined && ollamaContextTokens === undefined) {
      return this.base;
    }
    return {
      ...this.base,
      ...(ollamaBaseUrl === undefined ? {} : { ollamaBaseUrl }),
      ...(ollamaContextTokens === undefined ? {} : { ollamaContextTokens }),
    };
  }

  /** Browser-safe view of the editable values and where they came from. */
  view(): ServerSettingsView {
    const current = this.current();
    return {
      ollamaBaseUrl: current.ollamaBaseUrl,
      ollamaBaseUrlSource: this.source(
        this.overrides.ollamaBaseUrl !== undefined,
        this.environment.ollamaBaseUrl,
      ),
      ollamaContextTokens: current.ollamaContextTokens ?? null,
      ollamaContextTokensSource: this.source(
        this.overrides.ollamaContextTokens !== undefined,
        this.environment.ollamaContextTokens,
      ),
    };
  }

  /** Copies an environment with the dashboard's Ollama values applied. */
  applyToEnvironment(
    source: Readonly<Record<string, string | undefined>>,
  ): Record<string, string | undefined> {
    const env = { ...source };
    const { ollamaBaseUrl, ollamaContextTokens } = this.overrides;
    if (ollamaBaseUrl !== undefined) {
      env['FARMBENCH_OLLAMA_BASE_URL'] = ollamaBaseUrl;
    }
    if (ollamaContextTokens !== undefined) {
      env['FARMBENCH_OLLAMA_CONTEXT_TOKENS'] = String(ollamaContextTokens);
    }
    return env;
  }

  /** Saves validated Ollama values, overriding the server environment. */
  async setOllama(input: {
    readonly baseUrl?: string;
    readonly contextTokens?: number | null;
  }): Promise<void> {
    if (input.baseUrl === undefined && input.contextTokens === undefined) {
      throw new TypeError('At least one Ollama setting is required');
    }
    const next: {
      ollamaBaseUrl?: string;
      ollamaContextTokens?: number;
    } = { ...this.overrides };
    if (input.baseUrl !== undefined) {
      next.ollamaBaseUrl = normalizeServerBaseUrl(input.baseUrl);
    }
    if (input.contextTokens === null) {
      delete next.ollamaContextTokens;
    } else if (input.contextTokens !== undefined) {
      next.ollamaContextTokens = normalizeOllamaContextTokens(
        input.contextTokens,
      );
    }
    this.overrides = next;
    await this.persist();
  }

  /** Drops saved values so the environment or defaults apply again. */
  async resetOllama(): Promise<void> {
    this.overrides = {};
    await this.persist();
  }

  private source(
    overridden: boolean,
    fromEnvironment: boolean,
  ): ServerSettingSource {
    if (overridden) return 'dashboard';
    return fromEnvironment ? 'environment' : 'default';
  }

  private async persist(): Promise<void> {
    const payload: PersistedServerSettings = {
      version: SETTINGS_FILE_VERSION,
      settings: { ...this.overrides },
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

async function readPersisted(
  filePath: string,
): Promise<ServerSettingsOverrides> {
  let text: string;
  try {
    text = await readFile(filePath, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return {};
    throw error;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw invalidSettingsFile(filePath);
  }
  return parsePersisted(parsed, filePath);
}
