/** Empty-herd probe: zero-head cohort pricing, health and per-head arithmetic. */
import { loadCatalogBundle } from '/workspace/farmer-bench/src/farmbench/catalog/loader.ts';
import { canonicalHash } from '/workspace/farmer-bench/src/farmbench/core/canonical.ts';
import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { removeHeadAndValue } from '/workspace/farmer-bench/src/farmbench/engine/livestock-value.ts';
import { buildStartingState } from '/workspace/farmer-bench/src/farmbench/engine/scenario.ts';
import { livestockNavValueCents } from '/workspace/farmer-bench/src/farmbench/engine/zone-observability.ts';
import { assertStateInvariants } from '/workspace/farmer-bench/src/farmbench/engine/state/invariants.ts';
import { computeNav } from '/workspace/farmer-bench/src/farmbench/engine/scoring.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';

const bundle = await loadCatalogBundle();
const base = buildStartingState(bundle);
const openingHerd = base.livestock[0];
if (openingHerd === undefined) throw new Error('missing starting herd');
const emptyHerd = { ...openingHerd, head: 0, healthPct: 100 };
const emptyState = { ...base, livestock: [emptyHerd] };
const emptySessionRun = await createRun({ seed: '1' });
emptySessionRun.state.livestock[0] = {
  ...emptySessionRun.state.livestock[0],
  head: 0,
  healthPct: 100,
};
const session = createSession(emptySessionRun);

function finiteNumbers(value: unknown, path = '$'): string[] {
  const bad: string[] = [];
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) bad.push(`${path}=${String(value)}`);
    return bad;
  }
  if (value === null || typeof value !== 'object') return bad;
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    bad.push(...finiteNumbers(child, `${path}.${key}`));
  }
  return bad;
}

function attempt(fn: () => unknown) {
  try {
    return { ok: true, value: fn() };
  } catch (error) {
    return { ok: false, errorType: error instanceof Error ? error.name : typeof error, message: error instanceof Error ? error.message : String(error) };
  }
}

const out: Record<string, unknown> = {};
out.stateInvariants = attempt(() => assertStateInvariants(emptyState));
out.hash = attempt(() => canonicalHash(emptyState));
out.navOpeningRelation = attempt(() => livestockNavValueCents(emptyHerd, openingHerd));
out.navNoOpening = attempt(() => livestockNavValueCents(emptyHerd, undefined));
out.nav = attempt(() => computeNav(emptyState));
if ((out.nav as { ok: boolean }).ok) out.navFinite = finiteNumbers((out.nav as { value: unknown }).value);
out.removeHeadZeroRequest = attempt(() => removeHeadAndValue(emptyHerd, 0));
out.removeHeadOneRequest = attempt(() => removeHeadAndValue(emptyHerd, 1));
out.healthZeroHerd = attempt(() => ({
  head: emptyHerd.head,
  healthPct: emptyHerd.healthPct,
  finite: Number.isFinite(emptyHerd.healthPct),
}));
out.readTools = [];
for (const [name, args] of [
  ['get_herd_status', { herdId: openingHerd.id }],
  ['get_herd_health_status', { herdId: openingHerd.id }],
  ['get_herd_guide', { herdId: openingHerd.id }],
  ['get_livestock_movements', { herdId: openingHerd.id }],
] as const) {
  let env: unknown;
  let thrown: unknown;
  try {
    env = await invokeTool(session, name, args);
  } catch (error) {
    thrown = error;
  }
  out.readTools.push({
    name,
    threw: thrown === undefined ? null : String(thrown),
    code: env === undefined ? null : (env as { code?: string }).code,
    nonFinite: env === undefined ? [] : finiteNumbers((env as { data?: unknown }).data),
  });
}
// Mutate healthPct to NaN directly and check the guards.
const nanHealth = { ...emptyHerd, healthPct: Number.NaN };
out.nanHealthPct = {
  invariants: attempt(() => assertStateInvariants({ ...base, livestock: [nanHealth] })),
  hash: attempt(() => canonicalHash({ ...base, livestock: [nanHealth] })),
  nav: attempt(() => computeNav({ ...base, livestock: [nanHealth] })),
};
console.log(JSON.stringify(out, null, 2));
