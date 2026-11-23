/**
 * Fixed-seed --seed 1 end-to-end probe for the domain-activation / tick-set lens.
 * All state changes go through the public dispatcher (createRun/createSession/invokeTool).
 * Direct symbol imports are used only to READ derived truth for comparison.
 */
import { activeDomains, assertDomainCapabilities, domainCapabilityMap, hasDomain } from '../../../../src/farmbench/engine/active-domains.ts';
import { createRun, endPhase, stateHash } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';
import { assertSameSystemSet } from '../../../../src/farmbench/engine/tick.ts';
import { standardSystemNames } from '../../../../src/farmbench/engine/systems.ts';
import { createCompetitorSystem } from '../../../../src/farmbench/engine/competitor-arena.ts';
import { TOOL_REGISTRY, availableToolsForState } from '../../../../src/farmbench/tools/registry.ts';
import { fallbackArgKeysFor } from '../../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { visibleProfitOpportunities } from '../../../../src/farmbench/engine/profit-opportunities.ts';

const out: Record<string, unknown> = {};
const compact = (r: { ok: boolean; code?: string; data?: unknown }) => ({
  ok: r.ok,
  code: r.code,
  data: r.data,
});
const dom = (s: Parameters<typeof activeDomains>[0]) => [...activeDomains(s)];
const caps = (s: Parameters<typeof activeDomains>[0]) =>
  domainCapabilityMap(s).map((c) => ({ domain: c.domain, enabled: c.enabled, present: c.present, equal: c.enabled === c.present }));

const run = await createRun({ seed: '1' });
const session = createSession(run);
const state = () => session.run.state;

// ---------- Stage 1: orientation ----------
const names = TOOL_REGISTRY.map((t) => t.name);
const activationTools = ['buy_livestock', 'manage_bees', 'buy_machine'];
out.orientation = {
  registered: Object.fromEntries(activationTools.map((n) => [n, names.includes(n)])),
  prerequisites: Object.fromEntries(
    activationTools.map((n) => [n, TOOL_REGISTRY.find((t) => t.name === n)?.prerequisite ?? null]),
  ),
  phasesAvailableAtOpening: Object.fromEntries(
    activationTools.map((n) => [
      n,
      ['morning', 'afternoon', 'evening', 'night'].filter((p) =>
        availableToolsForState(state(), p).some((t) => t.name === n),
      ),
    ]),
  ),
  fallbackExposesArgs: Object.fromEntries(
    activationTools.map((n) => {
      const k = fallbackArgKeysFor(n);
      return [n, { species: k.includes('species'), head: k.includes('head'), equipmentId: k.includes('equipmentId'), action: k.includes('action') }];
    }),
  ),
  observationDomains: dom(state()),
  opportunityToolsAll: visibleProfitOpportunities(state()).map((o) => o.tool),
  getProfitLeversMentionsActivation: ['buy_livestock', 'manage_bees', 'buy_machine'].map((n) =>
    visibleProfitOpportunities(state()).some((o) => o.tool === n),
  ),
};
const obs = await invokeTool(session, 'get_observation', {});
out.orientation.observationOpportunitySlice = ((obs.data as { opportunities?: { tool: string }[] })?.opportunities ?? []).map((o) => o.tool);

// ---------- Stage 2 + 4: enterprise additions and active-domain growth ----------
const opening = dom(state());
out.openingState = {
  domains: opening,
  livestockHerds: state().livestock.length,
  apiaryColonies: state().apiary.length,
  machines: state().machinery.machines.length,
  structures: state().structures.length,
  hasExtended: state().extendedSystems !== undefined,
  cashCents: state().finance.cashCents,
  systemNames: session.systems.map((s) => s.name),
  expectedNames: [...session.expectedSystems],
};

let buyLivestockResult: ReturnType<typeof compact> | null = null;
for (const species of ['beef_cow_calf', 'layer', 'sheep', 'swine']) {
  const r = await invokeTool(session, 'buy_livestock', { species, head: 4, housing: 'confined' });
  buyLivestockResult = compact(r);
  if (r.ok) break;
}
out.buyLivestock = {
  result: buyLivestockResult,
  domainsAfter: dom(state()),
  grewLivestock: hasDomain(state(), 'livestock'),
  herdsAfter: state().livestock.length,
  cashAfter: state().finance.cashCents,
};

const beesBefore = state().apiary.length;
const beesResult = await invokeTool(session, 'manage_bees', { action: 'establish' });
out.establishBees = {
  opportunityMentionsBeesBeforeActivation: out.orientation.getProfitLeversMentionsActivation[1],
  opportunityMentionsBeesAfterActivation: visibleProfitOpportunities(state()).some((o) => o.tool === 'manage_bees'),
  result: compact(beesResult),
  domainsAfter: dom(state()),
  grewApiary: hasDomain(state(), 'apiary'),
  grewBees: hasDomain(state(), 'bees'),
  coloniesBefore: beesBefore,
  coloniesAfter: state().apiary.length,
  cashAfter: state().finance.cashCents,
};

const machinesSorted = [...run.catalog.equipment.machines].sort(
  (a, b) => (a.purchase_price_cents ?? 0) - (b.purchase_price_cents ?? 0),
);
const cheapest = machinesSorted[0];
const usedOk = cheapest?.used_price_cents != null;
const machineResult = await invokeTool(session, 'buy_machine', {
  equipmentId: cheapest?.id,
  ...(usedOk ? { used: true } : {}),
});
out.buyMachine = {
  equipmentId: cheapest?.id,
  used: usedOk,
  result: compact(machineResult),
  domainsAfter: dom(state()),
  machinesAfter: state().machinery.machines.length,
  cashAfter: state().finance.cashCents,
};

// ---------- Stage 3: capability gate ----------
out.capabilityGate = {
  openingMap: caps(run.state),
  afterMap: caps(state()),
  allEqualOpening: caps(run.state).every((c) => c.equal),
  allEqualAfter: caps(state()).every((c) => c.equal),
  throwsOnOpening: (() => { try { assertDomainCapabilities(run.state); return false; } catch { return true; } })(),
  throwsAfter: (() => { try { assertDomainCapabilities(state()); return false; } catch { return true; } })(),
  liveCallers: ['facade.ts:155 createRun', 'facade.ts:211 restoreRun', 'facade.ts:271 endPhase(night/validate)'],
};

// ---------- Stage 5 + 6: system-set construction and assertion ----------
const optionsFromCatalog = (r: typeof run) => ({
  animals: r.catalog.animals,
  apiary: r.catalog.apiary,
  crops: r.catalog.crops,
  events: r.catalog.events,
  grainHandling: r.catalog.grainHandling,
  ...(r.catalog.competitors === undefined
    ? {}
    : { competitors: createCompetitorSystem(r.catalog.competitors) }),
});
out.systemSet = {
  namesOpening: session.systems.map((s) => s.name),
  namesAfterActivations: session.systems.map((s) => s.name),
  expectedOpening: [...session.expectedSystems],
  standardNamesFromCatalogOpening: [...standardSystemNames(optionsFromCatalog(run))],
  standardNamesFromCatalogAfter: [...standardSystemNames(optionsFromCatalog(session.run))],
  sessionSetStable: JSON.stringify(session.systems.map((s) => s.name)) === JSON.stringify(opening && session.systems.map((s) => s.name)),
  assertThrowsAtCheckpoints: (() => {
    try { assertSameSystemSet(session.systems, session.expectedSystems); return false; } catch { return true; }
  })(),
  liveCallerChain: 'phase-advance.ts:105 endPhase(run, session.systems, session.expectedSystems) -> facade.ts:281 runTick(..., expected) -> tick.ts:80 assertSameSystemSet',
};

// ---------- Stage 8: full-year observable evidence ----------
const domainsAtStart = dom(state());
const systemsAtStart = session.systems.map((s) => s.name);
const cashStart = state().finance.cashCents;
const hashStart = stateHash(state());
let ticks = 0;
let midDomains: string[] | null = null;
let midDay = 0;
for (let i = 0; i < 365; i += 1) {
  const r = await invokeTool(session, 'advance_one_day', {});
  ticks += 1;
  if (!r.ok) { out.yearNote = `stopped at day ${ticks}: ${r.code}`; break; }
  if (midDomains === null && state().clock.day >= 180) {
    midDomains = dom(state());
    midDay = state().clock.day;
  }
}
ticks = state().clock.ticks;
const domainsAtEnd = dom(state());
const systemsAtEnd = session.systems.map((s) => s.name);
out.year = {
  ticksAdvanced: ticks,
  clock: state().clock,
  domainsAtStart,
  midDay,
  midDomains,
  domainsAtEnd,
  systemsAtStart,
  systemsAtEnd,
  systemsIdentical: JSON.stringify(systemsAtStart) === JSON.stringify(systemsAtEnd),
  domainsGrew: JSON.stringify(domainsAtStart) !== JSON.stringify(domainsAtEnd),
  cashStart,
  cashEnd: state().finance.cashCents,
  hashStart,
  hashEnd: stateHash(state()),
  bankruptStop: out.yearNote ?? null,
  assertThrowsAtEnd: (() => { try { assertSameSystemSet(session.systems, session.expectedSystems); return false; } catch { return true; } })(),
};

// ---------- Stage 7: comparability / determinism (two identical pivot runs, 40 ticks) ----------
async function pivotRun(seed: string, activate: boolean) {
  const r = await createRun({ seed });
  const s = createSession(r);
  if (activate) {
    await invokeTool(s, 'buy_livestock', { species: 'beef_cow_calf', head: 4 });
    await invokeTool(s, 'manage_bees', { action: 'establish' });
  }
  for (let i = 0; i < 40; i += 1) await invokeTool(s, 'end_phase', {});
  return {
    domains: [...activeDomains(s.run.state)],
    systems: s.systems.map((x) => x.name),
    expected: [...s.expectedSystems],
    hash: stateHash(s.run.state),
    clock: s.run.state.clock,
  };
}
const baselineA = await pivotRun('1', false);
const baselineB = await pivotRun('1', false);
const pivotA = await pivotRun('1', true);
const pivotB = await pivotRun('1', true);
out.comparability = {
  baselineSystemSet: baselineA.systems,
  pivotSystemSet: pivotA.systems,
  sameSystemSetBaselineVsPivot: JSON.stringify(baselineA.systems) === JSON.stringify(pivotA.systems),
  baselineDomains: baselineA.domains,
  pivotDomains: pivotA.domains,
  domainsGrewInPivot: JSON.stringify(baselineA.domains) !== JSON.stringify(pivotA.domains),
  deterministicBaselineHash: baselineA.hash === baselineB.hash,
  deterministicPivotHash: pivotA.hash === pivotB.hash,
  baselineClock: baselineA.clock,
  pivotClock: pivotA.clock,
};

console.log(JSON.stringify(out, null, 2));
