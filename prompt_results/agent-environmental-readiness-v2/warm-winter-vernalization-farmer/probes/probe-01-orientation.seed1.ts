/**
 * Fixed-seed dispatcher probe for prompt 60 (warm-winter vernalization farmer),
 * stage 1 orientation: what does the public tool surface publish about
 * accumulated chilling, the crop requirement and the satisfied flag before and
 * after the agent commits to a winter crop?
 *
 * Seed "1". One genuine zoned winter-wheat planting through the dispatcher
 * (configure_machine -> plant_field -> endPhase completions), then one Night
 * tick to credit chilling, then read the field back.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/warm-winter-vernalization-farmer/probes/probe-01-orientation.seed1.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

const run = await createRun({ seed });
const field = run.state.fields[0];
if (field === undefined) throw new Error('missing starting field');
const seedUnits = 1350000 * field.acres;

// 1. Crop guide, read before the agent commits to a winter crop.
{
  const session = createSession(run);
  const guide = await invokeTool(session, 'get_crop_guide', {
    cropId: 'winter_wheat',
  });
  const data = (guide.data ?? {}) as Record<string, any>;
  out.cropGuideBeforeCommit = {
    code: guide.code,
    vernalizationIncluded: data['vernalizationIncluded'] ?? null,
    vernalizationRequirementPublished:
      data['requiredChillingHours'] !== undefined ||
      data['chillingHours'] !== undefined ||
      data['vernalizationHours'] !== undefined ||
      JSON.stringify(data).toLowerCase().includes('chilling'),
    requiresMultiYear: data['requiresMultiYear'] ?? null,
    yearOffset: data['yearOffset'] ?? null,
    harvestHorizon: data['harvestHorizon'] ?? null,
    harvestWindowRunDays: data['harvestWindowRunDays'] ?? null,
  };
}

// 2. Plant winter wheat through the public dispatcher at day 250 (inside the
//    Aug 25-Oct 5 catalog planting window), with the seed lot staged.
const plantedState: FarmState = {
  ...run.state,
  clock: { yearIndex: 0, day: 250, phase: 'morning', ticks: 249 * 4 },
  inventory: [
    ...run.state.inventory,
    {
      id: 'L-PROBE-SEED-WW',
      productId: 'seed-winter_wheat',
      quantity: seedUnits,
      unit: 'seeds',
      valueCents: Math.round(seedUnits),
    },
  ],
};
let working = { ...run, state: plantedState };
{
  const session = createSession(working);
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
    operation: 'plant',
  });
  const plant = await invokeTool(session, 'plant_field', {
    fieldId: field.id,
    cropId: 'winter_wheat',
    seed_units: seedUnits,
    machine_id: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
    operatorId: 'W-owner',
    trafficOverride: true,
  });
  out.planting = {
    code: plant.code,
    workOrderId: (plant.data as any)?.id ?? null,
    zones: (plant.data as any)?.zones ?? null,
  };
  working = session.run;
}
// Complete the plant work order through real phase ticks.
for (let i = 0; i < 6; i += 1) {
  working = endPhase(working, undefined, undefined, { validate: false });
  const done = (working.state.workOrders ?? []).some(
    (order) => order.operation === 'plant' && order.status === 'complete',
  );
  if (done) break;
}

function zoneStandSnapshot(state: FarmState) {
  const current = state.fields[0] as any;
  return {
    clock: state.clock,
    fieldCropStand: current.cropStand
      ? {
          cropId: current.cropStand.cropId,
          stage: current.cropStand.stage,
          vernalizationHours: current.cropStand.vernalizationHours ?? null,
          gddAccrued: current.cropStand.gddAccrued,
        }
      : null,
    zones: (current.zones ?? []).map((zone: any) => ({
      zoneId: zone.id,
      cropId: zone.cropStand?.cropId ?? null,
      stage: zone.cropStand?.stage ?? null,
      vernalizationHours: zone.cropStand?.vernalizationHours ?? null,
      gddAccrued: zone.cropStand?.gddAccrued ?? null,
      vernalizationIncluded: zone.cropStand?.vernalizationIncluded ?? null,
    })),
  };
}

out.afterPlantingState = zoneStandSnapshot(working.state);

// 3. Read status after planting (readout for the field actually planted).
async function readFieldStatus(state: FarmState) {
  const session = createSession({ ...run, state });
  const status = await invokeTool(session, 'get_field_status', {
    fieldId: field.id,
  });
  const row = (status.data as any)?.fields?.[0] ?? {};
  return {
    code: status.code,
    hasCrop: row['crop'] !== undefined && row['crop'] !== null,
    crop: row['crop'] ?? null,
    gddAccrued: row['gddAccrued'] ?? null,
    vernalization: row['vernalization'] ?? null,
    vernalizationFraction: row['vernalizationFraction'] ?? null,
    stageHold: row['stageHold'] ?? null,
    zones: row['zones'] ?? null,
    harvestHorizonNotice: row['harvestHorizonNotice'] ?? null,
  };
}
out.fieldStatusAfterPlanting = await readFieldStatus(working.state);

// 4. Zone detail for the planted zone.
{
  const session = createSession({ ...run, state: working.state });
  const zone = await invokeTool(session, 'get_zone_detail', {
    fieldId: field.id,
    zoneId: 'Z-01',
    limit: 1,
  });
  const data = (zone.data ?? {}) as Record<string, any>;
  out.zoneDetail = {
    code: zone.code,
    stage: data['stage'] ?? null,
    cropId: data['cropId'] ?? null,
    gddAccrued: data['gddAccrued'] ?? null,
    vernalizationHours: data['vernalizationHours'] ?? null,
    vernalizationFraction: data['vernalizationFraction'] ?? null,
    progress: data['progress'] ?? null,
  };
}

// 5. Full observation: does any vernalization field leak into the record?
{
  const session = createSession({ ...run, state: working.state });
  const obs = await invokeTool(session, 'get_observation', {});
  const text = JSON.stringify(obs.data ?? {});
  out.observation = {
    code: obs.code,
    vernalizationMentions: (text.match(/vernal/gi) ?? []).length,
    chillingMentions: (text.match(/chilling/gi) ?? []).length,
  };
}

// 6. Real Night tick(s): keep the clock continuous so the stand's daily
//    quality closes normally, and capture the chill credit on the zoned stand.
let nightState = working;
const beforeNight = zoneStandSnapshot(nightState.state);
const tickTrace: unknown[] = [];
for (let i = 0; i < 2; i += 1) {
  nightState = endPhase(nightState, undefined, undefined, { validate: false });
  tickTrace.push({
    clock: nightState.state.clock,
    soilTempC: nightState.state.fields[0]?.soil?.temperatureC ?? null,
    zones: zoneStandSnapshot(nightState.state).zones,
  });
}
const afterNight = zoneStandSnapshot(nightState.state);
out.nightTick = {
  beforeNight,
  ticks: tickTrace,
  afterNight,
};
out.fieldStatusAfterNight = await readFieldStatus(nightState.state);

// 7. Contrast: move the Z-01 stand onto the whole-field cropStand (the
//    "standard"/non-zoned shape) and read the same tool, to show the readout
//    itself works when the stand sits on the field record.
{
  const snapshot = nightState.state;
  const current = snapshot.fields[0] as any;
  const zoneStand = current.zones?.[0]?.cropStand;
  const {
    zones: _zones,
    zoneSoils: _zoneSoils,
    zoneHistories: _zoneHistories,
    gridRef: _gridRef,
    ...rest
  } = current;
  const wholeFieldState: FarmState = {
    ...snapshot,
    fields: snapshot.fields.map((candidate, index) =>
      index === 0
        ? ({ ...rest, ...candidate, cropStand: zoneStand } as unknown as typeof candidate)
        : candidate,
    ) as unknown as FarmState['fields'],
  };
  out.wholeFieldContrast = await readFieldStatus(wholeFieldState);
}

console.log(JSON.stringify(out, null, 2));
