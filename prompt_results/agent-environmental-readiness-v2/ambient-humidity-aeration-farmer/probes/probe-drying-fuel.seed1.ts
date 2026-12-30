/**
 * Fixed-seed dispatcher probe for drying fuel + heat docking (prompt 52):
 * does `manage_storage action=dry` burn fuel and hit the target moisture, and
 * can the agent reach heat damage through the public tool surface?
 * Run: bun prompt_results/agent-environmental-readiness-v2/ambient-humidity-aeration-farmer/probes/probe-drying-fuel.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  DRYER_FUEL_GALLONS_PER_BU_PER_POINT,
  MAX_DRYING_AIR_TEMP_C,
  cropHeatDamageShare,
  dryerBatchFuelGallons,
  effectiveDryingAirTempC,
  estimateDrying,
  heatDamageShare,
  maxDryingAirTempCForCrop,
} from '../../../../src/farmbench/engine/drying.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const run = await createRun({ seed });

out.pure = {
  estimateDrying: estimateDrying(1000, 22, 15, 8),
  dryerBatchFuelGallons: dryerBatchFuelGallons(1000, 7, DRYER_FUEL_GALLONS_PER_BU_PER_POINT),
  constants: {
    DRYER_FUEL_GALLONS_PER_BU_PER_POINT,
    MAX_DRYING_AIR_TEMP_C,
    cornCeiling: maxDryingAirTempCForCrop('corn'),
    dryBeanCeiling: maxDryingAirTempCForCrop('dry_bean'),
  },
  heatDamage: {
    atCeiling60: heatDamageShare({ dryingTempC: 60, moisturePct: 22, exposureHours: 6 }),
    at75: heatDamageShare({ dryingTempC: 75, moisturePct: 22, exposureHours: 6 }),
    at90: heatDamageShare({ dryingTempC: 90, moisturePct: 22, exposureHours: 6 }),
    beanAt45: cropHeatDamageShare(
      { dryingTempC: 45, moisturePct: 22, exposureHours: 6 },
      'dry_bean',
    ),
  },
  effectiveTempWithoutPersistedDryer: effectiveDryingAirTempC(undefined, 'corn'),
};

function wetLotState(state: FarmState, moisturePct: number, day = 250): FarmState {
  return {
    ...state,
    clock: { ...state.clock, day, phase: 'afternoon', ticks: (day - 1) * 4 + 1 },
    structures: [
      ...state.structures,
      {
        id: 'BIN-DRY',
        name: 'Dryer bin',
        capacity: 20_000,
        capacityUnit: 'bu',
        condition: 95,
        resaleValueCents: 50_000,
      },
    ],
    inventory: [
      {
        id: 'LOT-DRY',
        productId: 'corn',
        quantity: 1_000,
        unit: 'bu',
        valueCents: 500_000,
        moisturePct,
        grade: 'grade_2',
        storageStructureId: 'BIN-DRY',
        storageQuality: {
          cropId: 'corn',
          handlingClass: 'grain',
          moisturePct,
          storedYearIndex: 0,
          storedDay: day,
          storageLossPct: 0,
        },
      },
    ],
  };
}

// 1) Dry 22% corn to 15% through the dispatcher.
const state1 = wetLotState(run.state, 22);
const session1 = createSession({ ...run, state: state1 });
const cashBefore = session1.run.state.finance.cashCents;
const dryResult = await invokeTool(session1, 'manage_storage', {
  action: 'dry',
  lotId: 'LOT-DRY',
  targetMoisturePct: 15,
});
const after1 = session1.run.state;
const lot1 = after1.inventory.find((l) => l.id === 'LOT-DRY');
out.dryCall = {
  code: dryResult.code,
  data: dryResult.data,
  moistureAfter: lot1?.moisturePct,
  quantityAfter: lot1?.quantity,
  gradeAfter: lot1?.grade,
  cashDeltaCents: after1.finance.cashCents - cashBefore,
  dryingBatches: after1.dryingBatches,
  ledgerTail: after1.ledger.postings.slice(-3).map((e) => ({
    memo: e.memo,
    entries: e.entries,
  })),
};

// 2) Heat-damage reachability through the tool surface: try to set 90 C.
const state2 = wetLotState(run.state, 22);
const session2 = createSession({ ...run, state: state2 });
const setTemp = await invokeTool(session2, 'manage_storage', {
  action: 'set_drying_temp',
  cropId: 'corn',
  temperatureC: 90,
});
const dryerAfterSet = session2.run.state.dryer;
const dryResult2 = await invokeTool(session2, 'manage_storage', {
  action: 'dry',
  lotId: 'LOT-DRY',
  targetMoisturePct: 15,
  dryingTempC: 90,
});
const after2 = session2.run.state;
const lot2 = after2.inventory.find((l) => l.id === 'LOT-DRY');
out.attemptedHotDry = {
  setTempCode: setTemp.code,
  setTempData: setTemp.data,
  persistedDryerAirTempC: dryerAfterSet?.airTemperatureC,
  dryCode: dryResult2.code,
  dryData: dryResult2.data,
  lotGradeAfter: lot2?.grade,
  lotHeatDamageApplied: (lot2 as any)?.heatDamageApplied ?? null,
  lotMoistureAfter: lot2?.moisturePct,
};

// 3) Dry beans: the 35 C ceiling would dock if the setpoint could exceed it.
const beanState = {
  ...wetLotState(run.state, 22),
  inventory: [
    {
      id: 'LOT-BEAN',
      productId: 'dry_bean',
      quantity: 1_000,
      unit: 'bu',
      valueCents: 500_000,
      moisturePct: 22,
      grade: 'grade_2',
      storageStructureId: 'BIN-DRY',
      storageQuality: {
        cropId: 'dry_bean',
        handlingClass: 'grain',
        moisturePct: 22,
        storedYearIndex: 0,
        storedDay: 250,
        storageLossPct: 0,
      },
    },
  ],
};
const beanSession = createSession({ ...run, state: beanState });
const beanSet = await invokeTool(beanSession, 'manage_storage', {
  action: 'set_drying_temp',
  cropId: 'dry_bean',
  temperatureC: 90,
});
const beanDry = await invokeTool(beanSession, 'manage_storage', {
  action: 'dry',
  lotId: 'LOT-BEAN',
  targetMoisturePct: 15,
});
const beanLot = beanSession.run.state.inventory.find((l) => l.id === 'LOT-BEAN');
out.beanDry = {
  setTempCode: beanSet.code,
  appliedTempC: (beanSet.data as any)?.airTemperatureC,
  dryCode: beanDry.code,
  heatDamageShare: (beanDry.data as any)?.heatDamageShare,
  gradeAfter: beanLot?.grade,
  heatDamageApplied: (beanLot as any)?.heatDamageApplied ?? null,
  maxDryingAirTempC: (beanDry.data as any)?.maxDryingAirTempC,
};

console.log(JSON.stringify(out, null, 2));
