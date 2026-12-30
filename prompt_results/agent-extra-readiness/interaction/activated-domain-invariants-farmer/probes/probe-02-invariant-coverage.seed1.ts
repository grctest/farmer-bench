/**
 * Fixed-seed (seed=1) probe: after activating all eight real optional domains
 * through public tools, run the invariant hub's per-domain verdicts, then
 * corrupt one field per domain in an in-memory clone to confirm each newly
 * active domain is actually validated (fail-fast) rather than skipped.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/activated-domain-invariants-farmer/probes/probe-02-invariant-coverage.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { activeDomains } from '../../../../../src/farmbench/engine/active-domains.ts';
import {
  assertStateInvariants,
  stateInvariantVerdicts,
} from '../../../../../src/farmbench/engine/state/invariants.ts';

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

async function activateAllRealDomains() {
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
}

await activateAllRealDomains();
const state = session.run.state;

const report: Record<string, unknown> = {
  seed,
  domains: [...activeDomains(state)],
  hubDomainCount: stateInvariantVerdicts(state).length,
  baselineAllOk: stateInvariantVerdicts(state).every((v) => v.ok),
  liveCallers: {
    dispatcher: 'src/farmbench/runner/dispatcher.ts:1660',
    tick: 'src/farmbench/engine/tick.ts:122',
    facade: 'src/farmbench/engine/facade.ts:221/281/337/386',
    snapshotRead: 'src/farmbench/persistence/snapshot-storage.ts:378',
  },
};

type Corruption = { domain: string; corrupt: (s: any) => void };
const corruptions: Corruption[] = [
  {
    domain: 'farm',
    corrupt: (s) => {
      s.fields[0].soil.nitrateNitrogenKgHa = -5;
    },
  },
  {
    domain: 'livestock',
    corrupt: (s) => {
      s.livestock[0].healthPct = 200;
    },
  },
  {
    domain: 'apiary',
    corrupt: (s) => {
      s.apiary[0].colony.miteLevel = 5;
    },
  },
  {
    domain: 'machinery',
    corrupt: (s) => {
      s.machinery.machines[0].condition = 200;
    },
  },
  {
    domain: 'storage',
    corrupt: (s) => {
      s.structures[0].condition = -1;
    },
  },
  {
    domain: 'manure',
    corrupt: (s) => {
      s.extendedSystems.compliance.manureManagementPlan.initialFiledAt.day = 999;
    },
  },
  {
    domain: 'aquaculture',
    corrupt: (s) => {
      s.extendedSystems.aquaculture.ponds[0].healthPct = 200;
    },
  },
];

const corruptionResults: Record<string, unknown> = {};
for (const { domain, corrupt } of corruptions) {
  const clone = structuredClone(state);
  corrupt(clone);
  let threw: string | null = null;
  try {
    assertStateInvariants(clone);
  } catch (error) {
    threw = error instanceof Error ? error.message : String(error);
  }
  const failures = stateInvariantVerdicts(clone)
    .filter((v) => !v.ok)
    .map((v) => ({ domain: v.domain, error: v.error }));
  corruptionResults[domain] = { threw, failures };
}
report['domainCorruption'] = corruptionResults;

console.log(JSON.stringify(report, null, 2));
