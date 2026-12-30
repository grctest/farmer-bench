/**
 * Fixed-seed (seed=1) probe: activate every real optional domain through the
 * public dispatcher tool surface, then inspect activeDomains, the observation
 * active-domain/capability surface, visible profit opportunities, and the final
 * 8-domain coverage state.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/activated-domain-invariants-farmer/probes/probe-01-domain-activation-orientation.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { activeDomains } from '../../../../../src/farmbench/engine/active-domains.ts';
import { visibleProfitOpportunities } from '../../../../../src/farmbench/engine/profit-opportunities.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const base = await createRun({ seed, catalog });
const session = createSession({ ...base, state: structuredClone(base.state) });

function snapshot(label: string) {
  const state = session.run.state;
  return {
    label,
    domains: [...activeDomains(state)],
    opportunities: visibleProfitOpportunities(state).map((o) => o.id),
  };
}

async function observationSlice() {
  const env = await invokeTool(session, 'get_observation', {});
  const data = env.data as any;
  return {
    domains: data?.domains,
    capabilities: (data?.capabilities ?? []).map((c: any) => ({
      domain: c.domain,
      enabled: c.enabled,
      present: c.present,
    })),
    observationOpportunities: (data?.opportunities ?? []).map((o: any) => ({
      id: o.id,
      tool: o.tool,
      requires: o.requires,
    })),
    availableTools: {
      manage_bees: (env.availableTools ?? []).includes('manage_bees'),
      build_fish_pond: (env.availableTools ?? []).includes('build_fish_pond'),
      stock_fish_pond: (env.availableTools ?? []).includes('stock_fish_pond'),
      manage_manure: (env.availableTools ?? []).includes('manage_manure'),
      file_report: (env.availableTools ?? []).includes('file_report'),
      count: (env.availableTools ?? []).length,
    },
  };
}

const report: Record<string, unknown> = { seed };
report['initial'] = snapshot('initial');
report['initialObservation'] = await observationSlice();

// 1) apiary + bees via manage_bees establish
const bees = await invokeTool(session, 'manage_bees', { action: 'establish' });
report['establishApiary'] = {
  code: bees.code,
  domains: [...activeDomains(session.run.state)],
  observation: await observationSlice(),
};

// 2) manure: register a 10,000 kg facility (>= 500 AU) then file the MMP
const facility = await invokeTool(session, 'manage_manure', {
  action: 'register',
  facilityId: 'MF-001',
  kind: 'lagoon',
  capacityKg: 10000,
});
const mmpStatus = await invokeTool(session, 'get_mmp_status', {});
const mmp = await invokeTool(session, 'file_report', { report_type: 'mmp' });
report['manureActivation'] = {
  registerCode: facility.code,
  mmpRequired: (mmpStatus.data as any)?.mmpRequired,
  effectiveAnimalUnits: (mmpStatus.data as any)?.effectiveAnimalUnits,
  fileCode: mmp.code,
  domains: [...activeDomains(session.run.state)],
  observation: await observationSlice(),
};

// 3) aquaculture: raise cash (sell surplus kit), financed cheapest parcel, borrow, build pond
const sold: string[] = [];
for (const machineId of [
  'combine_class7',
  'grain_header_20ft',
  'corn_header_8row',
  'planter_8row',
  'sprayer_pull_60ft',
]) {
  const r = await invokeTool(session, 'sell_machine', { machineId });
  if (r.code === 'OK') sold.push(machineId);
}
const buy = await invokeTool(session, 'buy_land', {
  parcelId: 'crp_ready_strip_35',
  financed: true,
});
const borrow = await invokeTool(session, 'borrow_operating_line', {
  amountCents: 5_000_000,
});
const fieldId = (buy.data as any)?.fieldId;
const pond = await invokeTool(session, 'build_fish_pond', {
  fieldId,
  acres: 35,
});
report['aquacultureActivation'] = {
  soldMachines: sold,
  buyLandCode: buy.code,
  buyLandFieldId: fieldId,
  borrowCode: borrow.code,
  buildPondCode: pond.code,
  pondData: pond.data,
  domains: [...activeDomains(session.run.state)],
  observation: await observationSlice(),
};

report['final'] = snapshot('final');
report['finalObservation'] = await observationSlice();

console.log(JSON.stringify(report, null, 2));
