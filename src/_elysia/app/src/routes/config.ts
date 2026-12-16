import { Elysia } from 'elysia';
import { countBy, entries, map, pipe, sortBy } from 'remeda';
import { listTools } from '../benchmark.ts';
import type { ServerContext } from '../context.ts';
import { badRequest, notFound, ok } from '../errors.ts';
import type { RequestContext, RouteContext } from '../http.ts';
import { routeParam } from '../http.ts';
import {
  type CatalogDomainView,
  type CatalogToolView,
  type HealthView,
  OllamaSettingsSetSchema,
  ProviderKeySetSchema,
  ProviderParamsSchema,
} from '../protocol.ts';
import { isProviderKeyId } from '../provider-keys.ts';
import { catalogView, configView } from '../redact.ts';
import { jsonBodyTransform } from '../request.ts';

// @lat: [[operator-dashboard#Operator dashboard#Read-only evidence routes#Configuration and model routes]]
function healthView(context: ServerContext): HealthView {
  const memory = process.memoryUsage();
  return {
    status: 'ok',
    uptimeMs: Math.max(0, Date.now() - context.startedAt),
    version: context.version,
    protocolVersion: 1,
    jobs: {
      running: context.jobs.jobs.runningCount(),
      queued: context.jobs.jobs.queuedCount(),
    },
    sessions: context.metrics.sessions,
    sseClients: context.metrics.sseClients,
    memory: { rssBytes: memory.rss, heapUsedBytes: memory.heapUsed },
  };
}

function domainCounts(tools: readonly CatalogToolView[]): CatalogDomainView[] {
  return pipe(
    tools,
    countBy((tool) => tool.domain),
    entries(),
    map(([domain, count]) => ({ domain, tools: count })),
    sortBy((view) => view.domain),
  );
}

export function createConfigRoutes(context: ServerContext) {
  const tools: CatalogToolView[] = listTools().map((tool) => ({
    name: tool.name,
    domain: tool.domain,
    action: tool.action,
    phase: tool.phase,
    description: tool.description,
    readOnly: tool.readOnly === true,
    acceptsDryRun: tool.acceptsDryRun === true,
  }));
  const domains = domainCounts(tools);
  const catalog = context.catalog;

  return new Elysia({ name: 'config-routes' })
    .get('/api/health', ({ request }: RequestContext) =>
      ok(request, healthView(context)),
    )
    .get('/api/config', ({ request }: RequestContext) =>
      ok(
        request,
        configView(
          context.settings,
          context.version,
          context.providerKeys.views(),
          context.serverSettings?.view(),
        ),
      ),
    )
    .put(
      '/api/config/ollama',
      async ({
        request,
        body,
      }: RouteContext & {
        body: {
          readonly baseUrl?: string;
          readonly contextTokens?: number | null;
        };
      }) => {
        if (context.serverSettings === undefined) {
          throw notFound('Server settings are unavailable');
        }
        try {
          await context.serverSettings.setOllama({
            ...(body.baseUrl === undefined ? {} : { baseUrl: body.baseUrl }),
            ...(body.contextTokens === undefined
              ? {}
              : { contextTokens: body.contextTokens }),
          });
        } catch (error) {
          throw badRequest(
            error instanceof Error ? error.message : 'Invalid Ollama settings',
          );
        }
        return ok(request, context.serverSettings.view());
      },
      {
        body: OllamaSettingsSetSchema,
        transform: jsonBodyTransform(
          OllamaSettingsSetSchema,
          'ollama settings request',
        ),
      },
    )
    .delete('/api/config/ollama', async ({ request }: RequestContext) => {
      if (context.serverSettings === undefined) {
        throw notFound('Server settings are unavailable');
      }
      await context.serverSettings.resetOllama();
      return ok(request, context.serverSettings.view());
    })
    .put(
      '/api/config/provider-keys/:provider',
      async ({
        request,
        params,
        body,
      }: RouteContext & { body: { readonly key: string } }) => {
        const provider = routeParam(params, 'provider');
        if (!isProviderKeyId(provider)) throw notFound('Unknown provider');
        try {
          await context.providerKeys.set(provider, body.key);
        } catch (error) {
          throw badRequest(
            error instanceof Error ? error.message : 'Invalid provider key',
          );
        }
        return ok(request, { providerKeys: context.providerKeys.views() });
      },
      {
        params: ProviderParamsSchema,
        body: ProviderKeySetSchema,
        transform: jsonBodyTransform(
          ProviderKeySetSchema,
          'provider key request',
        ),
      },
    )
    .delete(
      '/api/config/provider-keys/:provider',
      async ({ request, params }: RouteContext) => {
        const provider = routeParam(params, 'provider');
        if (!isProviderKeyId(provider)) throw notFound('Unknown provider');
        await context.providerKeys.remove(provider);
        return ok(request, { providerKeys: context.providerKeys.views() });
      },
      { params: ProviderParamsSchema },
    )
    .get('/api/catalog', ({ request }: RequestContext) =>
      ok(
        request,
        catalogView({
          hash: catalog.hash,
          counts: {
            tools: tools.length,
            domains: domains.length,
            crops: catalog.crops.crops.length,
            animals: catalog.animals.animals.length,
            products: catalog.products.products.length,
            machines: catalog.equipment.machines.length,
            parcels: catalog.parcels.parcels.length,
          },
          domains,
          tools,
        }),
      ),
    );
}
