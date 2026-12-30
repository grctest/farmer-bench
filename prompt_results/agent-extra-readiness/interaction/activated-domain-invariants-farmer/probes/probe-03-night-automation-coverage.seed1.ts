/**
 * Fixed-seed (seed=1) probe: after all eight real optional domains are active,
 * run a live Night tick through the dispatcher and record (a) the standing
 * automation execution log, (b) per-domain state deltas that prove a Night
 * effect actually ran, and (c) which automation rule kinds can target which
 * domains.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/activated-domain-invariants-farmer/probes/probe-03-night-automation-coverage.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { activeDomains } from '../../../../../src/farmbench/engine/active-domains.ts';
import { AUTOMATION_RULE_KINDS } from '../../../../../src/farmbench/engine/state/advanced-systems-state.ts';
import { AUTOMATION_ASSET_PROFILES } from '../../../../../src/farmbench/engine/automation-profiles.ts';
import { standardSystemNames } from '../../../../../src/farmbench/engine/systems.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const base = await createRun({ seed, catalog });
const session = createSession({ ...base, state: structuredClone(base.state) });

async function call(tool: string, args: Record<string, unknown>) {
  const result = await invokeTool(session, tool, args);
  if (result.code !== 'OK') {
    throw new Error(`${tool} failed: ${result.code} ${JSON.stringify(result.data)}`);
  }
  return result;
}

await call('manage_bees', { action: 'establish' });
await call('manage_manure', {
  action: 'register',
  facilityId: 'MF-001',
  kind: 'lagoon',
  capacityKg: 10000,
});
await call('file_report', { report_type: 'mmp' });
for (const machineId of [
  'combine_class7',
  'grain_header_20ft',
  'corn_header_8row',
  'planter_8row',
  'sprayer_pull_60ft',
]) {
  await call('sell_machine', { machineId });
}
const buy = await call('buy_land', {
  parcelId: 'crp_ready_strip_35',
  financed: true,
});
await call('borrow_operating_line', { amountCents: 5_000_000 });
await call('build_fish_pond', {
  fieldId: (buy.data as any).fieldId,
  acres: 35,
});

function summary() {
  const state = session.run.state;
  return {
    clock: { day: state.clock.day, phase: state.clock.phase },
    herd: state.livestock.map((h) => ({
      id: h.id,
      head: h.head,
      healthPct: h.healthPct,
    })),
    apiary: state.apiary.map((a) => ({
      id: a.colony.id,
      population: a.colony.population,
      honeyKg: a.colony.honeyKg,
      miteLevel: a.colony.miteLevel,
    })),
    ponds: (state.extendedSystems?.aquaculture?.ponds ?? []).map((p: any) => ({
      id: p.id,
      growthDays: p.growthDays,
      healthPct: p.healthPct,
    })),
    machinery: state.machinery.machines.slice(0, 2).map((m) => ({
      id: m.machineId,
      engineHours: m.engineHours,
      condition: m.condition,
    })),
    structures: state.structures.slice(0, 2).map((s) => ({
      id: s.id,
      condition: s.condition,
    })),
    manureFacility: (state.extendedSystems?.manureStorage?.facilities ?? []).map(
      (f: any) => ({ id: f.id, levelKg: f.levelKg }),
    ),
  };
}

const report: Record<string, unknown> = { seed };
report['domains'] = [...activeDomains(session.run.state)];
report['systemSet'] = standardSystemNames({});
report['automationRuleKinds'] = AUTOMATION_RULE_KINDS;
report['assetProfilesByRuleKind'] = Object.fromEntries(
  AUTOMATION_RULE_KINDS.map((kind) => [
    kind,
    Object.entries(AUTOMATION_ASSET_PROFILES)
      .filter(([, profile]) => profile.ruleKind === kind)
      .map(([assetKind]) => assetKind),
  ]),
);
report['before'] = summary();

// A standing irrigation_timer rule proves runNightAutomations is reached on the
// live tick even though no optional domain owns a Night asset profile.
const auto = await invokeTool(session, 'set_automation', {
  ruleType: 'irrigation_timer',
  fieldId: 'F-001',
  triggerPct: 90,
  amount: 6,
});
report['setAutomation'] = { code: auto.code, data: auto.data };

for (let index = 0; index < 3; index += 1) {
  const phase = await invokeTool(session, 'end_phase', {});
  if (phase.code !== 'OK') break;
}
report['after'] = summary();
report['lastAutomationNight'] =
  session.run.state.extendedSystems?.lastAutomationNight ?? null;
report['automationNotices'] = session.run.state.notices
  .filter((notice) => notice.code === 'AUTOMATION_EXECUTED')
  .map((notice) => notice.message);

console.log(JSON.stringify(report, null, 2));
