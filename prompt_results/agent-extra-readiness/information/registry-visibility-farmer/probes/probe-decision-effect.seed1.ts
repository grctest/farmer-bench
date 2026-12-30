/**
 * Fixed-seed probe (seed 1): does a visible information tool change a
 * decision? The public spray path gates on a fresh scouting record
 * (`sprayThresholdBlock`), so we compare spray before/after a scouting visit
 * on the same field and also verify reflection-phase gating and the
 * get_observation envelope's availableTools list.
 *
 * Run: bun prompt_results/agent-extra-readiness/information/registry-visibility-farmer/probes/probe-decision-effect.seed1.ts
 */
import {
  createRun,
  type FarmState,
} from '../../../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../../../src/farmbench/engine/phenology.ts';
import { sprayThresholdBlock } from '../../../../../src/farmbench/tools/registry/field-work-resistance.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const out: Record<string, unknown> = { seed: '1' };
const run = await createRun({ seed: '1' });
const session = createSession(run);

const state = session.run.state;
const stand = createCropStand({
  cropId: 'corn',
  baseTempC: 10,
  gddTarget: 1200,
  plantingDay: 1,
  plantingYear: state.clock.yearIndex,
  populationFactor: 1,
  seedQuality: 0.95,
  soilClassMultiplier: 1,
  plantingFitness: 1,
  yieldPotentialPerAcre: 180,
  yieldUnit: 'bu',
  valuation: {
    kind: 'annual' as const,
    referencePriceCentsPerUnit: 500,
    harvestCostCentsPerUnit: 90,
    expectedCutsPerYear: 1,
    standLifeYears: 1,
    establishmentCostCentsPerAcre: 0,
  },
});
const withStand = {
  ...state,
  fields: state.fields.map((field) =>
    field.id === 'F-001' ? { ...field, cropStand: stand } : field,
  ),
} as FarmState;
session.run = { ...session.run, state: withStand };

const obs: any = await invokeTool(session, 'get_observation', {});
out.observation = {
  ok: obs.ok,
  code: obs.code,
  availableToolsIncludesBoth:
    Array.isArray(obs.availableTools) &&
    obs.availableTools.includes('get_info_network') &&
    obs.availableTools.includes('scout_field_visit'),
  availableToolCount: obs.availableTools?.length,
};

const sprayArgs = {
  fieldId: 'F-001',
  productId: 'herbicide-broadleaf',
  rateLPerAc: 1,
};
const preScoutState = session.run.state;
out.scoutingGateBefore = sprayThresholdBlock(
  preScoutState,
  'F-001',
  'herbicide-broadleaf',
);
const sprayBefore: any = await invokeTool(session, 'spray_field', sprayArgs);
out.sprayBeforeScouting = {
  ok: sprayBefore.ok,
  code: sprayBefore.code,
  dataCode: sprayBefore.data?.code ?? null,
  enablingTool: sprayBefore.data?.enablingTool ?? null,
  enablingTools: sprayBefore.data?.enablingTools ?? null,
  reason: sprayBefore.data?.reason ?? null,
};

const scout: any = await invokeTool(session, 'scout_field_visit', {
  fieldId: 'F-001',
  focus: 'weed',
});
out.scout = {
  ok: scout.ok,
  code: scout.code,
  focus: scout.data?.record?.focus ?? null,
  treatment: scout.data?.treatment ?? null,
  observationValues: scout.data?.record?.observation?.values ?? null,
  fieldScoutingHistory:
    (session.run.state.fields[0]?.scoutingHistory ?? []).length,
  recordId: scout.data?.record?.id ?? null,
};

out.scoutingGateAfter = sprayThresholdBlock(
  session.run.state,
  'F-001',
  'herbicide-broadleaf',
);
const sprayAfter: any = await invokeTool(session, 'spray_field', sprayArgs);
out.sprayAfterScouting = {
  ok: sprayAfter.ok,
  code: sprayAfter.code,
  dataCode: sprayAfter.data?.code ?? null,
  enablingTool: sprayAfter.data?.enablingTool ?? null,
  reason: sprayAfter.data?.reason ?? null,
};

// Reflection: a read-only info tool stays callable; a mutating one is hidden
// and rejected, so discovery and gate stay consistent.
session.reflectionPhase = true;
const reflTools = new Set(availableTools(session));
const netReflection: any = await invokeTool(session, 'get_info_network', {});
const scoutReflection: any = await invokeTool(session, 'scout_field_visit', {
  fieldId: 'F-001',
  focus: 'weed',
});
out.reflection = {
  listedNetwork: reflTools.has('get_info_network'),
  listedScout: reflTools.has('scout_field_visit'),
  networkCall: { ok: netReflection.ok, code: netReflection.code },
  scoutCall: { ok: scoutReflection.ok, code: scoutReflection.code },
};

console.log(JSON.stringify(out, null, 2));
