/**
 * Fixed-seed economics lens for the `tmr-ration` entity (TMR-07).
 *
 * Seed: `farmbench-tmr-ration-audit-01`
 * Opening: `buildStartingState(catalog)` (shipped standard opening farm)
 * Horizon: 14 nights (short form of the 365-day recorded scenario)
 *
 * Runs three identical arms on the same opening dairy herd and compares:
 *   complete : a 4-component farm-mixed TMR, fed every night
 *   label    : a bought label-only TMR (no persisted components), fed nightly
 *   hay      : hay-only control
 *
 * Run: bun prompt_results/entity-readiness/input/tmr-ration/probes/tmr-economics-probe.ts
 */

import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { MILK_CATALOG_BASE_CENTS_PER_LB } from '../../../../../src/farmbench/engine/dairy-operations.ts';
import { createLivestockSystem } from '../../../../../src/farmbench/engine/livestock.ts';
import {
  TMR_COMPONENTS,
  tmrTopDressActive,
} from '../../../../../src/farmbench/engine/livestock-ration.ts';
import { buildStartingState } from '../../../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';
import { manageLivestock } from '../../../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../../../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { findTool } from '../../../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'farmbench-tmr-ration-audit-01';
const HORIZON_DAYS = 14;
const FEED_KG_PER_HEAD_DAY = 5;

type Arm = 'complete' | 'label' | 'hay';

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function addLot(
  state: FarmState,
  id: string,
  productId: string,
  quantity: number,
  valueCents: number,
  components?: readonly string[],
): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id,
        productId,
        quantity,
        unit: 'kg',
        valueCents,
        ...(components === undefined ? {} : { components }),
      },
    ],
  };
}

function buyDairy(state: FarmState): { state: FarmState; herdId: string } {
  const bought = buyLivestock(
    state,
    { speciesId: 'dairy_cow', head: 6 },
    { catalog },
  );
  if (bought.code !== 'OK') throw new Error('dairy purchase failed');
  const herd = bought.state.livestock.find(
    (candidate) => candidate.speciesId === 'dairy_cow',
  );
  if (herd === undefined) throw new Error('missing dairy herd');
  return { state: bought.state, herdId: herd.id };
}

function buyWagon(state: FarmState): FarmState {
  const tool = findTool('buy_machine');
  if (tool === undefined) throw new Error('buy_machine missing');
  const bought = tool.invoke(state, { equipmentId: 'tmr_mixer' }, { catalog });
  if (bought.code !== 'OK') throw new Error('wagon purchase failed');
  const machineId = String(dataOf(bought)['machineId']);
  const machines = bought.state.machinery.machines.map((machine) =>
    machine.machineId === machineId
      ? { ...machine, availableYearIndex: 0, availableDay: 1 }
      : machine,
  );
  return {
    ...bought.state,
    machinery: { ...bought.state.machinery, machines },
  };
}

function mixCompleteTmr(state: FarmState): { state: FarmState; lotId: string } {
  const tool = findTool('mix_tmr');
  if (tool === undefined) throw new Error('mix_tmr missing');
  const mixed = tool.invoke(
    state,
    {
      hayLotId: 'PROBE-HAY',
      hayKg: 200,
      silageLotId: 'PROBE-SIL',
      silageKg: 200,
      grainLotId: 'PROBE-GRN',
      grainKg: 550,
      mineralLotId: 'PROBE-MIN',
      mineralKg: 50,
    },
    { catalog },
  );
  if (mixed.code !== 'OK') throw new Error(`mix_tmr failed: ${mixed.code}`);
  return { state: mixed.state, lotId: String(dataOf(mixed)['lotId']) };
}

function runArm(arm: Arm): {
  readonly arm: Arm;
  readonly milkUnits: number;
  readonly navDeltaCents: number;
  readonly milkValueCents: number;
  readonly totalValueDeltaCents: number;
  readonly feedReserveKg: number;
  readonly herdHealthPct: number;
  readonly topDressActive: boolean;
  readonly weeklyMilkUnits: readonly number[];
} {
  const opening = buyDairy(buildStartingState(catalog));
  let state = opening.state;
  const herdId = opening.herdId;
  // The wagon is capital equipment both arms must own so the lens isolates the
  // ration, not the machine purchase.
  state = buyWagon(state);
  state = addLot(state, 'PROBE-HAY', 'hay', 4_000, 72_000);
  state = addLot(state, 'PROBE-SIL', 'silage', 4_000, 24_000);
  state = addLot(state, 'PROBE-GRN', 'cattle-grain', 4_000, 120_000);
  state = addLot(state, 'PROBE-MIN', 'mineral-mix', 1_000, 200_000);

  let feedLotId = 'PROBE-HAY';
  if (arm === 'complete') {
    const mixed = mixCompleteTmr(state);
    state = mixed.state;
    feedLotId = mixed.lotId;
  } else if (arm === 'label') {
    state = addLot(state, 'PROBE-LABEL', 'tmr-ration', 1_000, 45_000);
    feedLotId = 'PROBE-LABEL';
  }

  const system = createLivestockSystem(catalog.animals);
  const navBefore = computeNav(state).total;
  const weeklyMilkUnits: number[] = [];
  for (let day = 1; day <= HORIZON_DAYS; day += 1) {
    const feedKg = 6 * FEED_KG_PER_HEAD_DAY;
    const fed = manageLivestock(
      state,
      {
        action: 'feed',
        herdId,
        inventoryLotId: feedLotId,
        quantityKg: feedKg,
        ...(arm === 'complete' ? {} : {}),
      },
      { catalog },
    );
    if (fed.code !== 'OK') {
      throw new Error(`feed failed on day ${day}: ${fed.code}`);
    }
    state = fed.state;
    const clock = {
      ...state.clock,
      day,
      phase: 'night' as const,
      ticks: day * 4,
    };
    state = system.run(
      { ...state, clock },
      { completedClock: clock, seed: SEED },
    ) as FarmState;
    if (day % 7 === 0) {
      weeklyMilkUnits.push(
        state.livestock.find((herd) => herd.id === herdId)?.productUnits ?? 0,
      );
    }
  }
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  const milkUnits = herd?.productUnits ?? 0;
  const navDeltaCents = computeNav(state).total - navBefore;
  const milkValueCents = Math.round(milkUnits * MILK_CATALOG_BASE_CENTS_PER_LB);
  return {
    arm,
    milkUnits,
    navDeltaCents,
    milkValueCents,
    totalValueDeltaCents: navDeltaCents + milkValueCents,
    feedReserveKg: herd?.feedReserveKg ?? 0,
    herdHealthPct: herd?.healthPct ?? 0,
    topDressActive: tmrTopDressActive(herd ?? {}, state.clock),
    weeklyMilkUnits,
  };
}

function probeNegatives(): {
  readonly mixWithoutFeedStampsTopDress: boolean;
  readonly mixedLotCalibrationDebitPct: number;
  readonly calibratedDebitPct: number;
} {
  const opening = buyDairy(buildStartingState(catalog));
  let state = buyWagon(opening.state);
  state = addLot(state, 'PROBE-HAY', 'hay', 4_000, 72_000);
  state = addLot(state, 'PROBE-SIL', 'silage', 4_000, 24_000);
  state = addLot(state, 'PROBE-GRN', 'cattle-grain', 4_000, 120_000);
  state = addLot(state, 'PROBE-MIN', 'mineral-mix', 1_000, 200_000);
  const mixed = mixCompleteTmr(state);
  const afterMixHerd = mixed.state.livestock.find(
    (herd) => herd.id === opening.herdId,
  );
  const lot = mixed.state.inventory.find(
    (candidate) => candidate.id === mixed.lotId,
  );
  const calibrate = findTool('calibrate_equipment');
  if (calibrate === undefined) throw new Error('calibrate_equipment missing');
  const machine = state.machinery.machines.find(
    (candidate) => candidate.equipmentId === 'tmr_mixer',
  );
  const calibrated = calibrate.invoke(
    mixed.state,
    {
      machineId: machine?.machineId ?? '',
      kind: 'tmr_mixer',
    },
    { catalog },
  );
  if (calibrated.code !== 'OK') {
    throw new Error(`calibrate_equipment failed: ${calibrated.code}`);
  }
  const recalibratedMix = mixCompleteTmr({
    ...calibrated.state,
    inventory: calibrated.state.inventory.filter(
      (candidate) => candidate.productId !== 'tmr-ration',
    ),
  });
  const recalibratedLot = recalibratedMix.state.inventory.find(
    (candidate) => candidate.id === recalibratedMix.lotId,
  );
  return {
    mixWithoutFeedStampsTopDress: tmrTopDressActive(
      afterMixHerd ?? {},
      mixed.state.clock,
    ),
    mixedLotCalibrationDebitPct: lot?.tmrMix?.calibrationDebitPct ?? 0,
    calibratedDebitPct: recalibratedLot?.tmrMix?.calibrationDebitPct ?? 0,
  };
}

const results = {
  seed: SEED,
  opening: 'buildStartingState(catalog)',
  horizonDays: HORIZON_DAYS,
  feeds: {
    complete: TMR_COMPONENTS,
    label: ['tmr-ration'],
    hay: ['hay'],
  },
  arms: [runArm('complete'), runArm('label'), runArm('hay')],
  negatives: probeNegatives(),
};

console.log(JSON.stringify(results, null, 2));
