/** Implements the `farmbench models` provider-discovery command. */
import { type CliFlagSpec, enumFlag, parseCliOptions } from '../cli/args.ts';
import {
  type FarmBenchSettings,
  loadSettings,
  providerSecrets,
} from '../settings.ts';
import { MockProvider } from './mock.ts';
import { OllamaProvider } from './ollama.ts';
import { OpencodeProvider } from './opencode.ts';
import { OpenRouterProvider } from './openrouter.ts';
import { ScriptedProvider } from './scripted.ts';
import {
  PROVIDER_IDS,
  type ProviderAdapter,
  type ProviderId,
  type ProviderModel,
  type ProviderPreflight as ProviderPreflightResult,
  redactProviderText,
} from './types.ts';

type ModelsProvider = 'all' | ProviderId;

interface ModelsCliOptions {
  readonly provider: ModelsProvider;
  readonly model?: string;
}

/** One provider's discovery state, shared by the CLI and the operator server. */
export interface ProviderModelsReport {
  readonly provider: string;
  readonly preflight: ProviderPreflightResult;
  readonly models: readonly ProviderModel[];
  readonly error?: string;
}

const MODELS_HELP =
  'Usage: farmbench models [--provider <all|mock|scripted|openrouter|opencode|ollama>] [--model <id>]';

// @lat: [[tool-plumbing#Tool plumbing#Machinery and operations tools]]
/** Lists configured provider models and preflight state without starting a run. */
export async function runModelsCli(
  args: readonly string[],
  environment: Readonly<Record<string, string | undefined>>,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  if (args.includes('--help') || args.includes('-h')) {
    writeOutput(MODELS_HELP);
    return 0;
  }
  const options = parseModelsOptions(args, writeError);
  if (options === null) return 2;
  let settings: ReturnType<typeof loadSettings>;
  try {
    settings = loadSettings(environment);
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Invalid FarmBench settings.',
    );
    return 2;
  }

  const selected: Exclude<ModelsProvider, 'all'>[] =
    options.provider === 'all'
      ? ['openrouter', 'opencode', 'ollama', 'mock', 'scripted']
      : [options.provider];
  const providers: ProviderModelsReport[] = [];
  for (const provider of selected) {
    providers.push(
      await collectProviderModels(provider, settings, options.model),
    );
  }
  writeOutput(
    JSON.stringify(
      {
        kind: 'provider_models',
        schemaVersion: 1,
        providers,
      },
      null,
      2,
    ),
  );
  return 0;
}

/**
 * Collects preflight and model-list state for one provider.
 *
 * Shared by the `farmbench models` CLI and the operator server's model
 * picker. Discovery failures are reported in the result, never thrown.
 */
export async function collectProviderModels(
  provider: Exclude<ModelsProvider, 'all'>,
  settings: FarmBenchSettings,
  model?: string,
  timeoutMs?: number,
): Promise<ProviderModelsReport> {
  const adapter = createAdapter(provider, model, settings);
  return describeAdapter(adapter, providerSecrets(settings), timeoutMs);
}

/** Builds the requested discovery adapter without performing network work. */
function createAdapter(
  provider: Exclude<ModelsProvider, 'all'>,
  model: string | undefined,
  settings: FarmBenchSettings,
): ProviderAdapter {
  if (provider === 'openrouter') {
    return new OpenRouterProvider(settings.openRouterApiKey);
  }
  if (provider === 'opencode') {
    return new OpencodeProvider(settings.opencodeApiKey, {
      baseUrl: settings.opencodeBaseUrl,
    });
  }
  if (provider === 'ollama') {
    return new OllamaProvider(
      settings.ollamaBaseUrl,
      settings.ollamaContextTokens === undefined
        ? {}
        : { effectiveContextTokens: settings.ollamaContextTokens },
    );
  }
  if (provider === 'scripted') {
    return new ScriptedProvider(() => ({ calls: [] }), {
      models: [
        {
          id: model ?? 'scripted-model',
          contextTokens: 0,
          supportsTools: true,
        },
      ],
    });
  }
  return new MockProvider(
    model === undefined
      ? []
      : [{ id: model, contextTokens: 0, supportsTools: true }],
  );
}

/** Collects preflight and model-list state for one adapter. */
async function describeAdapter(
  adapter: ProviderAdapter,
  secrets: readonly string[],
  timeoutMs?: number,
): Promise<ProviderModelsReport> {
  const discovery = timeoutMs === undefined ? {} : { timeoutMs };
  try {
    const preflight =
      adapter.preflight === undefined
        ? {
            ok: true,
            provider: adapter.name,
            message: 'adapter has no preflight hook',
          }
        : await adapter.preflight(discovery);
    const models =
      adapter.listModels === undefined
        ? []
        : await adapter.listModels(discovery);
    return { provider: adapter.name, preflight, models };
  } catch (error) {
    return {
      provider: adapter.name,
      preflight: {
        ok: false,
        provider: adapter.name,
        message: 'provider discovery failed',
      },
      models: [],
      error:
        error instanceof Error
          ? redactProviderText(error.message, secrets)
          : 'provider discovery failed',
    };
  }
}

/** Shared spec-table parser; season/cli.ts keeps its bespoke loop for
 * repeatable/collecting flags (see note there). */
const MODELS_SPECS = [
  enumFlag(
    '--provider',
    'provider',
    ['all', ...PROVIDER_IDS],
    '--provider must be one of all, mock, scripted, openrouter, opencode, or ollama.',
  ),
  {
    flag: '--model',
    key: 'model',
    parse: (value: string) => value,
  } satisfies CliFlagSpec,
];

/** Parses provider-discovery options and rejects unknown flags. */
function parseModelsOptions(
  args: readonly string[],
  writeError: (text: string) => void,
): ModelsCliOptions | null {
  if (args.includes('--help') || args.includes('-h')) {
    writeError(
      'Usage: farmbench models [--provider <all|mock|scripted|openrouter|opencode|ollama>] [--model <id>]',
    );
    return null;
  }
  let parsed: Record<string, string | number>;
  try {
    parsed = parseCliOptions(args, 'models', MODELS_SPECS);
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Invalid models options.',
    );
    return null;
  }
  const provider = (parsed['provider'] as ModelsProvider | undefined) ?? 'all';
  const model = parsed['model'] as string | undefined;
  return model === undefined ? { provider } : { provider, model };
}
