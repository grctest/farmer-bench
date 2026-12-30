/**
 * Fixed-seed probe for prompt 60 (warm-winter vernalization farmer),
 * stage 5 recovery: after a failed / chilling-stalled winter stand, can the
 * agent replant or switch to a spring crop, and does the year settle one real
 * cash outcome?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/warm-winter-vernalization-farmer/probes/probe-05-recovery.seed1.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  harvestZone,
  type ZoneWithCrop,
} from '../../../../src/farmbench/engine/crop-zones.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const run = await createRun({ seed });
const field = run.state.fields[0];
if (field === undefined) throw new Error('missing starting field');
const wheatSeedUnits = 1350000 * field.acres;
const cornSeedUnits = 140000 * field.acres;

function clockAt(day: number): FarmState['clock'] {
  return { yearIndex: 0, day, phase: 'morning', ticks: (day - 1) * 4 };
}

/** Adds the probe seed lots without duplicating ids already in inventory. */
function withSeed(state: FarmState): FarmState {
  const existing = new Set(state.inventory.map((lot) => lot.id));
  const additions: FarmState['inventory'] = [];
  if (!existing.has('L-PROBE-SEED-WW')) {
    additions.push({
      id: 'L-PROBE-SEED-WW',
      productId: 'seed-winter_wheat',
      quantity: wheatSeedUnits,
      unit: 'seeds',
      valueCents: Math.round(wheatSeedUnits),
    });
  }
  if (!existing.has('L-PROBE-SEED-CORN')) {
    additions.push({
      id: 'L-PROBE-SEED-CORN',
      productId: 'seed-corn',
      quantity: cornSeedUnits,
      unit: 'seeds',
      valueCents: Math.round(cornSeedUnits),
    });
  }
  return { ...state, inventory: [...state.inventory, ...additions] };
}

function patchZones(
  state: FarmState,
  patch: (stand: any) => any,
  zoneStandStatus?: string,
): FarmState {
  return {
    ...state,
    fields: state.fields.map((candidate, index) => {
      if (index !== 0) return candidate;
      const zones = ((candidate as any).zones ?? []).map((zone: any) =>
        zone.cropStand === undefined
          ? zone
          : {
              ...zone,
              ...(zoneStandStatus === undefined
                ? {}
                : { standStatus: zoneStandStatus }),
              cropStand: patch(zone.cropStand),
            },
      );
      return { ...candidate, zones };
    }) as unknown as FarmState['fields'],
  };
}

function zoneSummary(state: FarmState) {
  return ((state.fields[0] as any).zones ?? []).map((zone: any) => ({
    zoneId: zone.id,
    cropId: zone.cropStand?.cropId ?? null,
    stage: zone.cropStand?.stage ?? null,
  }));
}

// ---------------------------------------------------------------- 1. real zoned winter-wheat planting
let planted = {
  ...run,
  state: withSeed({
    ...run.state,
    clock: clockAt(230),
    workOrders: [],
  }),
};
{
  const session = createSession(planted);
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
    operation: 'plant',
  });
  const plant = await invokeTool(session, 'plant_field', {
    fieldId: field.id,
    cropId: 'winter_wheat',
    seed_units: wheatSeedUnits,
    machine_id: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
    operatorId: 'W-owner',
    trafficOverride: true,
  });
  out.initialPlant = { code: plant.code };
  planted = session.run;
}
for (let i = 0; i < 6; i += 1) {
  if (
    (planted.state.workOrders ?? []).some(
      (order) => order.operation === 'plant' && order.status === 'complete',
    )
  ) {
    break;
  }
  planted = endPhase(planted, undefined, undefined, { validate: false });
}
out.afterInitialPlanting = {
  clock: planted.state.clock,
  zones: zoneSummary(planted.state),
};

// ---------------------------------------------------------------- 2. stalled stand cannot be terminated
const stalledState = patchZones(withSeed(planted.state), (stand) => ({
  ...stand,
  stage: 'vegetative',
  vernalizationHours: 200,
  gddAccrued: 400,
}));
{
  const session = createSession({ ...run, state: stalledState });
  const terminate = await invokeTool(session, 'terminate_crop', {
    fieldId: field.id,
  });
  out.terminateStalledStand = { code: terminate.code, data: terminate.data };
}

// ---------------------------------------------------------------- 3. failed stand -> replant gate
const failedState = patchZones(
  withSeed(planted.state),
  (stand) => ({
    ...stand,
    stage: 'failed',
    deathCause: 'frost',
    cumulativeQuality: 0.02,
  }),
  'failed',
);
{
  const session = createSession({ ...run, state: failedState });
  const noFlag = await invokeTool(session, 'plant_field', {
    fieldId: field.id,
    cropId: 'winter_wheat',
    seed_units: wheatSeedUnits,
    machine_id: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
    operatorId: 'W-owner',
    trafficOverride: true,
  });
  const flag = await invokeTool(session, 'plant_field', {
    fieldId: field.id,
    cropId: 'winter_wheat',
    seed_units: wheatSeedUnits,
    machine_id: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
    operatorId: 'W-owner',
    trafficOverride: true,
    replant: true,
  });
  out.replantAfterFailure = {
    withoutReplantFlag: {
      code: noFlag.code,
      data:
        noFlag.code === 'REPLANT_REQUIRED'
          ? {
              replant: (noFlag.data as any)?.replant ?? null,
            }
          : noFlag.data,
    },
    withReplantFlag: {
      code: flag.code,
      workOrderId:
        flag.code === 'OK' ? ((flag.data as any)?.id ?? null) : null,
    },
  };
}

// ---------------------------------------------------------------- 4. switch to spring corn
let cornState = {
  ...run,
  state: withSeed({
    ...failedState,
    workOrders: [],
    clock: clockAt(230),
  }),
};
{
  const session = createSession(cornState);
  const switchCrop = await invokeTool(session, 'plant_field', {
    fieldId: field.id,
    cropId: 'corn',
    seed_units: cornSeedUnits,
    machine_id: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
    operatorId: 'W-owner',
    trafficOverride: true,
    replant: true,
  });
  out.switchToSpringCorn = {
    code: switchCrop.code,
    data:
      switchCrop.code === 'OK'
        ? {
            id: (switchCrop.data as any).id,
            status: (switchCrop.data as any).status,
          }
        : switchCrop.data,
  };
  cornState = session.run;
}

// ---------------------------------------------------------------- 5. settle one real cash outcome
// Build a mature corn zone stand through the zone planting helper, harvest it
// through the zoned settlement helper, then sell the lot at the evening spot.
import { plantZone } from '../../../../src/farmbench/engine/crop-zones.ts';

let cashZones = (run.state.fields[0] as any).zones;
for (const zoneId of ['Z-01', 'Z-02']) {
  cashZones = plantZone(cashZones, {
    fieldId: field.id,
    zoneId,
    cropId: 'corn',
    day: 120,
    yearIndex: 0,
    zoneAcres: 20,
    soilTempC: 15,
    catalogMaxYield: 200,
    yieldUnit: 'bu',
    referencePriceCentsPerUnit: 400,
    baseTempC: 10,
    gddTarget: 1200,
    upperTempC: 30,
  });
}
cashZones = cashZones.map((zone: any) => ({
  ...zone,
  cropStand: {
    ...zone.cropStand,
    stage: 'mature',
    gddAccrued: 1200,
    cumulativeQuality: 0.9,
    dailyQuality: 0.9,
    biologicalYieldPerAcre: (zone.cropStand?.yieldPotentialPerAcre ?? 0) * 0.9,
  },
}));
const harvestDay = 280;
const harvestedOne = harvestZone(cashZones, {
  fieldId: field.id,
  zoneId: 'Z-01',
  day: harvestDay,
  yearIndex: 0,
  referencePriceCentsPerUnit: 400,
});
const harvestedTwo = harvestZone(harvestedOne.zones, {
  fieldId: field.id,
  zoneId: 'Z-02',
  day: harvestDay,
  yearIndex: 0,
  referencePriceCentsPerUnit: 400,
});
out.cornHarvest = {
  lots: [harvestedOne.lot, harvestedTwo.lot].map((lot) => ({
    id: lot.id,
    productId: lot.productId,
    quantity: lot.quantity,
    unit: lot.unit,
    grade: lot.grade ?? null,
    moisturePct: lot.moisturePct ?? null,
    valueCents: lot.valueCents,
  })),
};
{
  const sellState: FarmState = {
    ...run.state,
    clock: { yearIndex: 0, day: harvestDay, phase: 'evening', ticks: (harvestDay - 1) * 4 + 2 },
    inventory: [...run.state.inventory, harvestedOne.lot, harvestedTwo.lot],
  };
  const session = createSession({ ...run, state: sellState });
  const cashBefore = session.run.state.finance.cashCents;
  const lot = harvestedOne.lot;
  const sell = await invokeTool(session, 'sell_spot', {
    crop: 'corn',
    lotId: lot.id,
    quantity: lot.quantity,
  });
  out.sale = {
    code: sell.code,
    cashBefore,
    cashAfter: session.run.state.finance.cashCents,
    cashDeltaCents: session.run.state.finance.cashCents - cashBefore,
    data:
      sell.code === 'OK'
        ? {
            revenueCents: (sell.data as any)?.revenueCents ?? null,
            netCents: (sell.data as any)?.netCents ?? null,
            quantity: (sell.data as any)?.quantity ?? null,
          }
        : sell.data,
  };
}

console.log(JSON.stringify(out, null, 2));
