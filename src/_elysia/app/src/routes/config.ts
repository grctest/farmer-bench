import { Elysia } from 'elysia';
import { listTools } from '../benchmark.ts';
import type { ServerContext } from '../context.ts';
import { ok } from '../errors.ts';
import type { RequestContext } from '../http.ts';
import type {
  CatalogDomainView,
  CatalogToolView,
  HealthView,
} from '../protocol.ts';
import { catalogView, configView } from '../redact.ts';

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
  const counts = new Map<string, number>();
  for (const tool of tools) {
    counts.set(tool.domain, (counts.get(tool.domain) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([domain, count]) => ({ domain, tools: count }))
    .sort((left, right) => left.domain.localeCompare(right.domain));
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
      ok(request, configView(context.settings, context.version)),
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
