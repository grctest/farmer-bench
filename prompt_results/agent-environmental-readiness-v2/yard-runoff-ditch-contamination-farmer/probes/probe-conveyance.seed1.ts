/**
 * Fixed-seed engine probe (seed 1), stage 3 (conveyance):
 * do `waterwayConveyanceShare` and `waterwaySedimentLossKgHa` carry the routed
 * yard mass into the waterway?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/yard-runoff-ditch-contamination-farmer/probes/probe-conveyance.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  drainageNightEffects,
  waterwayConveyanceShare,
  waterwaySedimentLossKgHa,
  waterwaySedimentLossForField,
} from '../../../../src/farmbench/engine/tile-drainage.ts';
import { runNightAutomations } from '../../../../src/farmbench/engine/automation.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

function drainage(waterwayFraction: number, waterwayCondition?: number) {
  return {
    acres: 40,
    tileInstalled: true,
    tile: {
      spacingM: 15,
      depthM: 1.1,
      drainageCoefficientMmPerDay: 12,
      installCostCentsPerAcre: 95000,
    },
    wetSpotFraction: 0.12,
    waterwayFraction,
    ...(waterwayCondition === undefined ? {} : { waterwayCondition }),
  } as const;
}

out.conveyanceShareTable = [0, 0.05, 0.075, 0.125, 0.25].map((fraction) => ({
  waterwayFraction: fraction,
  condition1: waterwayConveyanceShare(drainage(fraction, 1) as any),
  condition05: waterwayConveyanceShare(drainage(fraction, 0.5) as any),
}));

out.sedimentTable = [
  { rainMm: 0, slopePct: 3, waterwayFraction: 0.075, condition: 1 },
  { rainMm: 46, slopePct: 3, waterwayFraction: 0.075, condition: 1 },
  { rainMm: 46, slopePct: 3, waterwayFraction: 0.075, condition: 0.2 },
  { rainMm: 46, slopePct: 8, waterwayFraction: 0.25, condition: 1 },
].map((input) => ({
  input,
  lossKgHa: waterwaySedimentLossKgHa({
    rainMm: input.rainMm,
    slopePct: input.slopePct,
    waterwayFraction: input.waterwayFraction,
    waterwayCondition: input.condition,
  }),
  fieldLossKgHa: waterwaySedimentLossForField({
    field: drainage(
      input.waterwayFraction,
      input.condition,
    ) as any,
    runoffMm: input.rainMm,
    slopePct: input.slopePct,
  }),
}));

const run = await createRun({ seed });
let session = createSession(run);
const fieldId = session.run.state.fields[0]?.id ?? '';
await invokeTool(session, 'install_tile', { fieldId });
const field = session.run.state.fields[0] as any;
const wetDay = 151;

const effects = drainageNightEffects(field.drainage, {
  waterMm: field.soil.waterMm,
  fieldCapacityMm: field.soil.fieldCapacityMm,
  runoffMm: 46,
  infiltrationMmPerDay: 12,
  rainMm: 46,
  yardRunoffTowardDitch: true,
  contained: false,
  runoffNutrientLossKgHa: 100,
  years: 0,
});
out.drainageNightEffectsKeys = Object.keys(effects);
out.drainageNightEffectsHasSediment = Object.keys(effects).some((key) =>
  /sediment|convey/i.test(key),
);
out.drainageNightEffectsYardRunoff = effects.yardRunoff;

const nightClock = {
  yearIndex: 0,
  day: wetDay,
  phase: 'night' as const,
  ticks: (wetDay - 1) * 4 + 3,
  hour: 21,
};
const wetState = { ...session.run.state, clock: nightClock };
const before = wetState.fields[0]?.drainage;
const routed = runNightAutomations(wetState, nightClock, seed, {
  yardRunoffTowardDitch: true,
  contained: false,
  useRunoffAuthority: true,
});
const after = routed.state.fields[0]?.drainage;
out.stateWaterwayBeforeAfter = {
  beforeCondition: before?.waterwayCondition,
  afterCondition: after?.waterwayCondition,
  beforePondMm: before?.pondDepthMm,
  afterPondMm: after?.pondDepthMm,
};

out.wiring = {
  yardRunoffRoutingReturnsConveyanceShare: false,
  yardRunoffRoutingReturnsSedimentLoss: false,
  waterwaySedimentLossForFieldLiveCallers: [
    'src/farmbench/engine/agronomy.ts:1550 (managed + tileInstalled field settlement)',
    'src/farmbench/tools/registry/observability.ts:2631 (get_drainage_risk readout)',
  ],
  yardRunoffReachesWaterwaySeam: false,
};

console.log(JSON.stringify(out, null, 2));
