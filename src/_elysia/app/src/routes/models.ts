import { Elysia } from 'elysia';
import {
  collectProviderModels,
  type FarmBenchSettings,
  PROVIDER_IDS,
  type ProviderId,
} from '../benchmark.ts';
import type { ServerContext } from '../context.ts';
import { badRequest, ok } from '../errors.ts';
import type { RequestContext } from '../http.ts';
import { ModelsQuerySchema, type ProviderModelsView } from '../protocol.ts';
import { createProviderModelCatalog } from '../provider-models.ts';
import { queryString } from '../request.ts';

// @lat: [[operator-dashboard#Operator dashboard#Provider keys]]
/** Discovery must answer the picker quickly even when a provider hangs. */
const PROVIDER_DISCOVERY_TIMEOUT_MS = 10_000;

/** Manual refreshes within this window reuse the cache instead of re-hitting a provider. */
const REFRESH_COOLDOWN_MS = 5_000;

function isProviderId(value: string): value is ProviderId {
  return (PROVIDER_IDS as readonly string[]).includes(value);
}

/** Builds the picker view from one provider discovery report. */
export async function providerModelsView(
  provider: ProviderId,
  settings: FarmBenchSettings,
): Promise<ProviderModelsView> {
  const report = await collectProviderModels(
    provider,
    settings,
    provider === 'mock' ? 'mock-model' : undefined,
    PROVIDER_DISCOVERY_TIMEOUT_MS,
  );
  return {
    provider: report.provider,
    preflight: { ok: report.preflight.ok, message: report.preflight.message },
    models: report.models.map((model) => ({
      id: model.id,
      contextTokens: model.contextTokens,
      supportsTools: model.supportsTools,
    })),
    fetchedAt: new Date().toISOString(),
    cached: false,
    ...(report.error === undefined ? {} : { error: report.error }),
  };
}

export function createModelRoutes(context: ServerContext) {
  const catalog = createProviderModelCatalog({
    load: (provider) =>
      providerModelsView(
        provider as ProviderId,
        context.providerKeys.settingsFor(context.settings),
      ),
  });
  const lastRefresh = new Map<string, number>();
  return new Elysia({ name: 'model-routes' }).get(
    '/api/models',
    async ({ request }: RequestContext) => {
      const url = new URL(request.url);
      const provider =
        queryString(url, 'provider', { maxLength: 32 }) ?? 'mock';
      if (!isProviderId(provider)) {
        throw badRequest(`provider must be one of ${PROVIDER_IDS.join(', ')}`);
      }
      const now = Date.now();
      const wantsRefresh =
        queryString(url, 'refresh', { maxLength: 8 }) === '1';
      const refresh =
        wantsRefresh &&
        now - (lastRefresh.get(provider) ?? 0) >= REFRESH_COOLDOWN_MS;
      if (refresh) lastRefresh.set(provider, now);
      const revision = context.providerKeys.revision?.() ?? 0;
      const cacheKey =
        provider === 'ollama'
          ? `ollama:${context.settings.ollamaBaseUrl}:${
              context.settings.ollamaContextTokens ?? ''
            }`
          : `${provider}:${revision}`;
      return ok(request, await catalog.load(provider, refresh, cacheKey));
    },
    { query: ModelsQuerySchema },
  );
}
