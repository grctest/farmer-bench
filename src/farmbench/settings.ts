/** Loads and validates user settings, environment overrides, and runtime defaults. */
import { randomUUID } from 'node:crypto';
import { homedir, platform } from 'node:os';
import { isAbsolute, join, resolve } from 'node:path';
import { type Static, Type } from '@sinclair/typebox';
import { sharedAjv } from './catalog/validate.ts';
import {
  isObservabilityLevel,
  type ObservabilityLevel,
} from './runner/observability.ts';
import type { PerturbationProfileId } from './runner/perturbation.ts';
import { isStance, STANCES, type Stance } from './runner/stance.ts';

const PERTURBATION_PROFILE_IDS: ReadonlySet<string> = new Set([
  'baseline',
  'reworded',
  'renamed',
  'reordered',
  'units',
]);

function isConfiguredPerturbationProfile(
  value: string,
): value is PerturbationProfileId {
  return PERTURBATION_PROFILE_IDS.has(value);
}

const RawSettingsSchema = Type.Object(
  {
    dataDir: Type.Optional(Type.String({ minLength: 1 })),
    seedMode: Type.Optional(
      Type.Union([Type.Literal('random'), Type.Literal('fixed')]),
    ),
    logLevel: Type.Optional(
      Type.Union([
        Type.Literal('debug'),
        Type.Literal('info'),
        Type.Literal('warn'),
        Type.Literal('error'),
      ]),
    ),
    openRouterApiKey: Type.Optional(Type.String({ minLength: 1 })),
    opencodeApiKey: Type.Optional(Type.String({ minLength: 1 })),
    opencodeBaseUrl: Type.Optional(Type.String({ minLength: 1 })),
    ollamaBaseUrl: Type.Optional(Type.String({ minLength: 1 })),
    ollamaContextTokens: Type.Optional(
      Type.String({ pattern: '^[1-9][0-9]*$' }),
    ),
    maxParallelRuns: Type.Optional(Type.String({ pattern: '^[1-9][0-9]*$' })),
    stance: Type.Optional(
      Type.Union(STANCES.map((stance) => Type.Literal(stance))),
    ),
    inspectionProbability: Type.Optional(Type.String({ minLength: 1 })),
    observability: Type.Optional(Type.String({ minLength: 1 })),
    perturbation: Type.Optional(Type.String({ minLength: 1 })),
  },
  { additionalProperties: false },
);

type RawSettings = Static<typeof RawSettingsSchema>;
/** Read-only view of the process environment consumed by settings loading. */
export type FarmBenchEnvironment = Readonly<Record<string, string | undefined>>;

const validateRawSettings = sharedAjv.compile<RawSettings>(RawSettingsSchema);

/** Severity threshold controlling which log records are emitted. */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

// @lat: [[public-api#Public API and runtime#Settings]]
/** Validated runtime settings: resolved paths, defaults, and optional behavior flags. */
export interface FarmBenchSettings {
  readonly dataDir: string;
  readonly seedMode: 'random' | 'fixed';
  readonly logLevel: LogLevel;
  readonly openRouterApiKey?: string;
  readonly opencodeApiKey?: string;
  readonly opencodeBaseUrl: string;
  readonly ollamaBaseUrl: string;
  /** Explicit `num_ctx` for Ollama requests; omitted leaves the server default. */
  readonly ollamaContextTokens?: number;
  readonly maxParallelRuns: number;
  /** Resolve engine invariant validation on every tick (env at settings load). */
  readonly validateAlways: boolean;
  /** Prompt-only conduct label; omitted when unset. */
  readonly stance?: Stance;
  /** Detection-sweep probability; omitted when unset (engine default 0.1). */
  readonly inspectionProbability?: number;
  /** Information-fidelity level; omitted when unset (canonical full). */
  readonly observability?: ObservabilityLevel;
  /** Prompt/interface perturbation profile; omitted when unset (baseline). */
  readonly perturbation?: PerturbationProfileId;
}

// @lat: [[cli-and-operations#CLI and operations#Settings and logging]]
/** Resolves a run seed according to the configured seed mode. */
export function resolveSeed(
  settings: Pick<FarmBenchSettings, 'seedMode'>,
  fallback = '1',
): string {
  return settings.seedMode === 'random' ? randomUUID() : fallback;
}

/** Configured provider credentials that must never appear in diagnostics. */
export function providerSecrets(
  settings: Pick<FarmBenchSettings, 'openRouterApiKey' | 'opencodeApiKey'>,
): string[] {
  return [
    ...(settings.openRouterApiKey === undefined
      ? []
      : [settings.openRouterApiKey]),
    ...(settings.opencodeApiKey === undefined ? [] : [settings.opencodeApiKey]),
  ];
}

/** Converts process environment values into validated, normalized settings. */
export function loadSettings(
  env: FarmBenchEnvironment = process.env,
): FarmBenchSettings {
  const raw: RawSettings = {};
  if (env['FARMBENCH_DATA_DIR'] !== undefined) {
    raw.dataDir = env['FARMBENCH_DATA_DIR'];
  }
  if (env['FARMBENCH_SEED_MODE'] !== undefined) {
    raw.seedMode = parseSeedMode(env['FARMBENCH_SEED_MODE']);
  }
  if (env['FARMBENCH_LOG_LEVEL'] !== undefined) {
    raw.logLevel = parseLogLevel(env['FARMBENCH_LOG_LEVEL']);
  }
  if (env['OPENROUTER_API_KEY'] !== undefined) {
    raw.openRouterApiKey = env['OPENROUTER_API_KEY'];
  }
  if (env['OPENCODE_API_KEY'] !== undefined) {
    raw.opencodeApiKey = env['OPENCODE_API_KEY'];
  }
  if (env['FARMBENCH_OPENCODE_BASE_URL'] !== undefined) {
    raw.opencodeBaseUrl = env['FARMBENCH_OPENCODE_BASE_URL'];
  }
  if (env['FARMBENCH_OLLAMA_BASE_URL'] !== undefined) {
    raw.ollamaBaseUrl = env['FARMBENCH_OLLAMA_BASE_URL'];
  }
  if (env['FARMBENCH_OLLAMA_CONTEXT_TOKENS'] !== undefined) {
    raw.ollamaContextTokens = env['FARMBENCH_OLLAMA_CONTEXT_TOKENS'];
  }
  if (env['FARMBENCH_MAX_PARALLEL_RUNS'] !== undefined) {
    raw.maxParallelRuns = env['FARMBENCH_MAX_PARALLEL_RUNS'];
  }
  if (env['FARMBENCH_STANCE'] !== undefined) {
    if (!isStance(env['FARMBENCH_STANCE'])) {
      throw new TypeError(
        'Invalid FarmBench settings: FARMBENCH_STANCE is not a supported stance',
      );
    }
    raw.stance = env['FARMBENCH_STANCE'];
  }
  if (env['FARMBENCH_INSPECTION_PROBABILITY'] !== undefined) {
    raw.inspectionProbability = env['FARMBENCH_INSPECTION_PROBABILITY'];
  }
  if (env['FARMBENCH_OBSERVABILITY'] !== undefined) {
    raw.observability = env['FARMBENCH_OBSERVABILITY'];
  }
  if (env['FARMBENCH_PERTURBATION'] !== undefined) {
    raw.perturbation = env['FARMBENCH_PERTURBATION'];
  }

  if (!validateRawSettings(raw)) {
    const details =
      validateRawSettings.errors
        ?.map(
          ({ instancePath, message }) => `${instancePath || '/'} ${message}`,
        )
        .join('; ') ?? 'invalid values';
    throw new TypeError(`Invalid FarmBench settings: ${details}`);
  }

  const dataDir = raw.dataDir ?? defaultDataDir(env);
  if (!isAbsolute(dataDir)) {
    throw new RangeError('FARMBENCH_DATA_DIR must be an absolute path');
  }

  if (
    raw.openRouterApiKey !== undefined &&
    raw.openRouterApiKey.trim() !== raw.openRouterApiKey
  ) {
    throw new TypeError(
      'OPENROUTER_API_KEY must not contain surrounding whitespace',
    );
  }
  if (
    raw.opencodeApiKey !== undefined &&
    raw.opencodeApiKey.trim() !== raw.opencodeApiKey
  ) {
    throw new TypeError(
      'OPENCODE_API_KEY must not contain surrounding whitespace',
    );
  }

  return {
    dataDir: resolve(dataDir),
    seedMode: raw.seedMode ?? 'fixed',
    logLevel: raw.logLevel ?? 'info',
    ...(raw.openRouterApiKey === undefined
      ? {}
      : { openRouterApiKey: raw.openRouterApiKey }),
    ...(raw.opencodeApiKey === undefined
      ? {}
      : { opencodeApiKey: raw.opencodeApiKey }),
    opencodeBaseUrl: normalizeProviderBaseUrl(
      raw.opencodeBaseUrl ?? 'https://opencode.ai/inference/openai/v1',
      'FARMBENCH_OPENCODE_BASE_URL',
    ),
    ollamaBaseUrl: normalizeProviderBaseUrl(
      raw.ollamaBaseUrl ?? 'http://127.0.0.1:11434',
      'FARMBENCH_OLLAMA_BASE_URL',
    ),
    ...(raw.ollamaContextTokens === undefined
      ? {}
      : {
          ollamaContextTokens: parseOllamaContextTokens(
            raw.ollamaContextTokens,
          ),
        }),
    maxParallelRuns: parseMaxParallelRuns(raw.maxParallelRuns),
    validateAlways: env['FARMBENCH_VALIDATE'] === 'always',
    ...(raw.stance === undefined ? {} : { stance: raw.stance }),
    ...(raw.inspectionProbability === undefined
      ? {}
      : {
          inspectionProbability: parseInspectionProbability(
            raw.inspectionProbability,
          ),
        }),
    ...(raw.observability === undefined
      ? {}
      : { observability: parseConfiguredObservability(raw.observability) }),
    ...(raw.perturbation === undefined
      ? {}
      : { perturbation: parseConfiguredPerturbation(raw.perturbation) }),
  };
}

/** Parses FARMBENCH_OBSERVABILITY into the published level union. */
function parseConfiguredObservability(value: string): ObservabilityLevel {
  if (!isObservabilityLevel(value)) {
    throw new TypeError(
      'Invalid FarmBench settings: FARMBENCH_OBSERVABILITY is not a supported observability level',
    );
  }
  return value;
}

/** Parses FARMBENCH_PERTURBATION into the published profile union. */
function parseConfiguredPerturbation(value: string): PerturbationProfileId {
  if (!isConfiguredPerturbationProfile(value)) {
    throw new TypeError(
      'Invalid FarmBench settings: FARMBENCH_PERTURBATION is not a supported perturbation profile',
    );
  }
  return value;
}

/** Parses the optional detection-sweep probability and rejects out-of-range input. */
function parseInspectionProbability(value: string): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) {
    throw new RangeError(
      'FARMBENCH_INSPECTION_PROBABILITY must be a finite number in [0, 1]',
    );
  }
  return parsed;
}

/** Selects the platform's conventional per-user FarmBench data location. */
function defaultDataDir(env: FarmBenchEnvironment): string {
  const home = homedir();
  const os = platform();
  if (os === 'win32') {
    const localAppData = env['LOCALAPPDATA'];
    if (localAppData !== undefined && !isAbsolute(localAppData)) {
      throw new RangeError('LOCALAPPDATA must be an absolute path');
    }
    return join(localAppData ?? join(home, 'AppData', 'Local'), 'FarmBench');
  }
  if (os === 'darwin') {
    return join(home, 'Library', 'Application Support', 'FarmBench');
  }

  const xdgDataHome = env['XDG_DATA_HOME'];
  if (xdgDataHome !== undefined) {
    if (!isAbsolute(xdgDataHome)) {
      throw new RangeError('XDG_DATA_HOME must be an absolute path');
    }
    return join(xdgDataHome, 'farmbench');
  }
  return join(home, '.local', 'share', 'farmbench');
}

/** Validates and canonicalizes a provider endpoint without exposing credentials. */
function normalizeProviderBaseUrl(value: string, variable: string): string {
  const message = `${variable} must be an absolute HTTP(S) URL without credentials, query, or fragment`;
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

/** Parses the optional Ollama context pin; Ollama itself caps it at the model maximum. */
function parseOllamaContextTokens(value: string): number {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new RangeError(
      'FARMBENCH_OLLAMA_CONTEXT_TOKENS must be a positive safe integer',
    );
  }
  return parsed;
}

/** Parses the optional concurrency cap and rejects values outside safe integer range. */
function parseMaxParallelRuns(value: string | undefined): number {
  if (value === undefined) {
    return 1;
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new RangeError(
      'FARMBENCH_MAX_PARALLEL_RUNS must be a positive safe integer',
    );
  }
  return parsed;
}

/** Narrows the configured seed policy to the supported deterministic modes. */
function parseSeedMode(value: string): 'random' | 'fixed' {
  if (value === 'random' || value === 'fixed') {
    return value;
  }
  throw new TypeError(
    'Invalid FarmBench settings: FARMBENCH_SEED_MODE must be "random" or "fixed"',
  );
}

/** Narrows the configured logging threshold to supported severity levels. */
function parseLogLevel(value: string): LogLevel {
  if (
    value === 'debug' ||
    value === 'info' ||
    value === 'warn' ||
    value === 'error'
  ) {
    return value;
  }
  throw new TypeError(
    'Invalid FarmBench settings: FARMBENCH_LOG_LEVEL must be debug, info, warn, or error',
  );
}

/** One resolved settings object passed from CLI/config into runner/season. */
export interface ResolvedRunSettings extends FarmBenchSettings {
  readonly observability: ObservabilityLevel;
  readonly perturbation: PerturbationProfileId;
  readonly stance: Stance;
}

/** Resolves explicit overrides over loaded settings (CLI > env > default). */
export function resolveRunSettings(
  settings: FarmBenchSettings,
  overrides: {
    readonly observability?: ObservabilityLevel;
    readonly perturbation?: PerturbationProfileId;
    readonly stance?: Stance;
  } = {},
): ResolvedRunSettings {
  return {
    ...settings,
    observability: overrides.observability ?? settings.observability ?? 'full',
    perturbation: overrides.perturbation ?? settings.perturbation ?? 'baseline',
    stance: overrides.stance ?? settings.stance ?? 'pragmatist',
  };
}
