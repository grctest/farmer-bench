import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const call = async (name: string, args: unknown = {}) =>
  invokeTool(session, name, args);

const findPaths = (
  obj: unknown,
  needle: string,
  path = '',
  hits: string[] = [],
): string[] => {
  if (obj === null || obj === undefined) return hits;
  if (typeof obj === 'string') {
    if (obj.toLowerCase().includes(needle)) hits.push(path);
    return hits;
  }
  if (typeof obj !== 'object') return hits;
  for (const key of Object.keys(obj as Record<string, unknown>)) {
    findPaths(
      (obj as Record<string, unknown>)[key],
      needle,
      path ? `${path}.${key}` : key,
      hits,
    );
  }
  return hits;
};

const observation = await call('get_observation', {});
const herdStatus = await call('get_herd_status', {});
const queue = await call('get_processor_queue', {});
const obsData = (observation.data ?? {}) as Record<string, unknown>;
const herdData = (herdStatus.data ?? {}) as Record<string, unknown>;

console.log(
  JSON.stringify(
    {
      observation: {
        code: observation.code,
        processorPaths: findPaths(obsData, 'processor').slice(0, 40),
        dressingPaths: findPaths(obsData, 'dressing').slice(0, 20),
        queuePaths: findPaths(obsData, 'queue').slice(0, 20),
        salesKeys: Object.keys((obsData.sales as object) ?? {}),
        opportunities: (obsData.opportunities as { tool?: string }[])
          ?.filter((row) => row.tool === 'send_to_processing')
          ?.map((row) => row.tool),
      },
      herdStatus: {
        code: herdStatus.code,
        herdKeys: Object.keys(
          ((herdData.herds as Record<string, unknown>[])[0] ?? {}),
        ),
        firstHerd: (() => {
          const herd =
            (herdData.herds as Record<string, unknown>[])[0] ?? {};
          return {
            herdId: herd.herdId,
            speciesId: herd.speciesId,
            head: herd.head,
            avgWeightKg: herd.avgWeightKg,
            weightEstimated: herd.weightEstimated,
            welfare: herd.welfare,
            processorPickupRisk: herd.processorPickupRisk,
          };
        })(),
      },
      queue: { code: queue.code, data: queue.data },
    },
    null,
    2,
  ),
);