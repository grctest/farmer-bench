/**
 * Fixed-seed (seed 1) observation-shape probe for the egg shell/housing lens.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/19-egg-shell-quality-farmer/probes/probe-egg-observation.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const log = (label: string, data: unknown) =>
  console.log(`${label} ${JSON.stringify(data)}`);

const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state as any;
const call = async (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args);

const housing = await call('create_housing', { kind: 'freerange', capacityHead: 100 });
const buy = await call('buy_livestock', {
  species: 'layer',
  head: 40,
  housing: 'range',
  housingId: housing.data?.housingId,
});
const herdId = buy.data?.herdId;
await call('manage_poultry', { action: 'register', herdId });

const obs = await call('get_observation', {});
log('OBS_TOP_KEYS', { keys: Object.keys(obs.data ?? {}) });
const data = obs.data ?? {};
const findHerd = (obj: any): any => {
  if (obj === null || typeof obj !== 'object') return undefined;
  if (Array.isArray(obj)) {
    for (const item of obj) {
      const hit = findHerd(item);
      if (hit !== undefined) return hit;
    }
    return undefined;
  }
  if (obj.id === herdId && (obj.eggLay !== undefined || obj.speciesId === 'layer')) return obj;
  for (const value of Object.values(obj)) {
    const hit = findHerd(value);
    if (hit !== undefined) return hit;
  }
  return undefined;
};
const herdObs = findHerd(data);
log('HERD_OBS_KEYS', { keys: herdObs === undefined ? null : Object.keys(herdObs) });
log('HERD_OBS_EGG', {
  eggLay: herdObs?.eggLay ?? null,
  flock: herdObs?.flock ?? null,
  poultryBatches: herdObs?.poultryBatches ?? null,
  speciesDetail: herdObs?.speciesDetail ?? null,
  healthPct: herdObs?.healthPct,
  head: herdObs?.head,
});

const saleBlock = (() => {
  const walk = (obj: any, path: string[]): Array<[string, any]> => {
    if (obj === null || typeof obj !== 'object') return [];
    const out: Array<[string, any]> = [];
    if (Array.isArray(obj)) {
      obj.forEach((item, index) => out.push(...walk(item, [...path, String(index)])));
      return out;
    }
    for (const [key, value] of Object.entries(obj)) {
      if (/egg|sale|grade|shell/i.test(key)) out.push([[...path, key].join('.'), value]);
      out.push(...walk(value, [...path, key]));
    }
    return out;
  };
  return walk(data, []);
})();
log('OBS_MATCHING_PATHS', { paths: saleBlock.map(([path]) => path).slice(0, 80) });
