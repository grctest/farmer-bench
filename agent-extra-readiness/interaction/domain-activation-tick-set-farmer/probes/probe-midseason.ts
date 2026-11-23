/**
 * Fixed-seed --seed 1 mid-season activation probe: activate at day ~180,
 * advance through the rest of the 365-day season, and compare the tick-system
 * set against a baseline run that never activates. Public dispatcher only.
 */
import { activeDomains, assertDomainCapabilities, domainCapabilityMap } from '../../../../src/farmbench/engine/active-domains.ts';
import { createRun, stateHash } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { assertSameSystemSet } from '../../../../src/farmbench/engine/tick.ts';

const out: Record<string, unknown> = {};
const dom = (s: Parameters<typeof activeDomains>[0]) => [...activeDomains(s)];
const gateThrows = (s: Parameters<typeof activeDomains>[0]) => {
  try { assertDomainCapabilities(s); return false; } catch { return true; }
};
const set = (s: ReturnType<typeof createSession>) => s.systems.map((x) => x.name);
const check = (s: ReturnType<typeof createSession>) => {
  try { assertSameSystemSet(s.systems, s.expectedSystems); return false; } catch { return true; }
};

async function advanceDays(s: ReturnType<typeof createSession>, n: number) {
  for (let i = 0; i < n; i += 1) {
    const r = await invokeTool(s, 'advance_one_day', {});
    if (!r.ok) return `stopped day ${i}: ${r.code}`;
  }
  return null;
}

const baseline = createSession(await createRun({ seed: '1' }));
const pivot = createSession(await createRun({ seed: '1' }));
await advanceDays(baseline, 180);
await advanceDays(pivot, 180);

out.atDay180 = {
  clock: pivot.run.state.clock,
  baselineDomains: dom(baseline.run.state),
  pivotDomains: dom(pivot.run.state),
  baselineSystems: set(baseline),
  pivotSystems: set(pivot),
  systemsEqual: JSON.stringify(set(baseline)) === JSON.stringify(set(pivot)),
  assertThrows: check(pivot),
  gateThrows: gateThrows(pivot.run.state),
  capabilityEqualFlags: domainCapabilityMap(pivot.run.state).map((c) => c.enabled === c.present),
};

const bees = await invokeTool(pivot, 'manage_bees', { action: 'establish' });
out.afterBeeActivation = {
  result: { ok: bees.ok, code: bees.code },
  clock: pivot.run.state.clock,
  domains: dom(pivot.run.state),
  systems: set(pivot),
  systemsEqualPrePost: JSON.stringify(set(pivot)) === JSON.stringify(set(baseline)),
  assertThrows: check(pivot),
  gateThrows: gateThrows(pivot.run.state),
  capabilityEqualFlags: domainCapabilityMap(pivot.run.state).map((c) => c.enabled === c.present),
  colonyPlacementConfigured: pivot.run.state.apiary[0]?.placementConfigured ?? null,
};

const machines = [...pivot.run.catalog.equipment.machines].sort(
  (a, b) => (a.purchase_price_cents ?? 0) - (b.purchase_price_cents ?? 0),
);
const machine = await invokeTool(pivot, 'buy_machine', {
  equipmentId: machines[0]?.id,
  ...(machines[0]?.used_price_cents != null ? { used: true } : {}),
});
out.afterSecondEnterprise = {
  result: { ok: machine.ok, code: machine.code },
  domains: dom(pivot.run.state),
  systems: set(pivot),
  systemsEqualPrePost: JSON.stringify(set(pivot)) === JSON.stringify(set(baseline)),
  assertThrows: check(pivot),
};

const advanceNote = await advanceDays(pivot, 185);
const baselineNote = await advanceDays(baseline, 185);
await advanceDays(pivot, 5);
await advanceDays(baseline, 5);
out.endOfYear = {
  advanceNote,
  baselineNote,
  pivotClock: pivot.run.state.clock,
  baselineClock: baseline.run.state.clock,
  pivotDomains: dom(pivot.run.state),
  baselineDomains: dom(baseline.run.state),
  systemsEqualEnd: JSON.stringify(set(pivot)) === JSON.stringify(set(baseline)),
  pivotSystems: set(pivot),
  pivotAssertThrows: check(pivot),
  pivotGateThrows: gateThrows(pivot.run.state),
  pivotHash: stateHash(pivot.run.state),
  baselineHash: stateHash(baseline.run.state),
  cashPivot: pivot.run.state.finance.cashCents,
  cashBaseline: baseline.run.state.finance.cashCents,
};

console.log(JSON.stringify(out, null, 2));
