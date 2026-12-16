/** Biofix acceptance tests: weed charge resolution, resistance inputs and profile authority. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  fieldMoaResistance,
  sprayModeOfAction,
  weedCompletionCharges,
} from '../../src/farmbench/engine/agronomy.ts';
import {
  CROP_PROTECTION_LABELS,
  DEFAULT_HERBICIDE_CARRYOVER,
  DEFAULT_WEED_SEEDBANK,
  RESISTANCE_UNDERDOSE_INCREMENT,
  resistanceFactorAfterSpray,
  scoutingVisibleResistance,
  WEED_TOOL_ECONOMICS,
  weedLadderCostOrdering,
  weedToolForOrder,
} from '../../src/farmbench/engine/application-constraints.ts';
import type { SimClock } from '../../src/farmbench/engine/clock.ts';
import { PEST_PROFILES } from '../../src/farmbench/engine/pests.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  advanceWeedSeedbank,
  decayHerbicideCarryover,
} from '../../src/farmbench/engine/soil.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { pestProfileForCrop } from '../../src/farmbench/tools/registry/field-work-advisory.ts';

// @lat: [[unit#Unit test suite#biofixes-weeds]]
const catalog = await loadCatalogBundle();
const clock: SimClock = {
  yearIndex: 1,
  day: 100,
  ticks: 100,
  phase: 'morning',
};

function sprayOrder(
  id: string,
  tick: number,
  rateLPerAcre: number,
  tankMixIds?: readonly string[],
): WorkOrderState {
  return {
    id,
    operation: 'spray',
    fieldId: 'F-001',
    acres: 10,
    machineId: null,
    operatorId: null,
    priority: 1,
    createdTick: tick,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 1,
    startedTick: tick,
    lastProgressTick: tick,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'spray_field',
      productId: 'herbicide-broadleaf',
      rateLPerAcre,
      ...(tankMixIds === undefined ? {} : { tankMixIds }),
    },
  } as WorkOrderState;
}

function sprayMode(order: WorkOrderState | undefined): string {
  const effectData = order?.effectData;
  return sprayModeOfAction(
    effectData !== undefined && 'productId' in effectData
      ? effectData
      : { productId: '' },
  );
}

describe('biofixes: weed economics and profile authority', () => {
  test('under-dose and tank-mix increments reach standard resistance', () => {
    const label = CROP_PROTECTION_LABELS['herbicide-broadleaf'];
    if (label === undefined) throw new Error('missing label');
    const underDosed = fieldMoaResistance(
      [sprayOrder('WO-UNDER', 100, label.maxRateLPerAcre * 0.5)],
      'F-001',
    );
    expect(underDosed).toBe(RESISTANCE_UNDERDOSE_INCREMENT);
    const fullRate = fieldMoaResistance(
      [sprayOrder('WO-FULL', 100, label.maxRateLPerAcre)],
      'F-001',
    );
    expect(fullRate).toBe(0);
    const conflict = fieldMoaResistance(
      [sprayOrder('WO-MIX', 100, label.maxRateLPerAcre, ['fungicide-generic'])],
      'F-001',
    );
    expect(conflict).toBeCloseTo(
      resistanceFactorAfterSpray(0, {
        underDosed: false,
        sameModeStreak: 1,
        tankMixConflict: true,
      }),
      6,
    );
    expect(underDosed).toBeGreaterThan(fullRate);
  });

  test('prior-season sprays seed resistance in chronological order', () => {
    const label = CROP_PROTECTION_LABELS['herbicide-broadleaf'];
    if (label === undefined) throw new Error('missing label');
    const rate = label.maxRateLPerAcre;
    const orders = [
      sprayOrder('WO-PRIOR-1', 100, rate),
      sprayOrder('WO-PRIOR-2', 200, rate),
      sprayOrder('WO-CURRENT', 1500, rate),
    ];
    expect(sprayMode(orders[0])).toBe(sprayMode(orders[2]));
    expect(fieldMoaResistance(orders, 'F-001')).toBeCloseTo(0.1, 6);
  });

  test('each prior spray contributes its own under-dose flag', () => {
    const label = CROP_PROTECTION_LABELS['herbicide-broadleaf'];
    if (label === undefined) throw new Error('missing label');
    const orders = [
      sprayOrder('WO-PRIOR-FULL', 100, label.maxRateLPerAcre),
      sprayOrder('WO-PRIOR-UNDER', 200, label.maxRateLPerAcre * 0.5),
      sprayOrder('WO-CURRENT', 1500, label.maxRateLPerAcre),
    ];
    expect(fieldMoaResistance(orders, 'F-001')).toBeCloseTo(
      RESISTANCE_UNDERDOSE_INCREMENT + 0.1,
      6,
    );
  });

  test('a resolved row hoe is charged at the hoe tier', () => {
    const state = buildStartingState(catalog);
    const machine = {
      machineId: 'M-HOE',
      equipmentId: 'row_hoe',
      configure: {},
    };
    const order = {
      id: 'WO-WEED-HOE',
      operation: 'weed',
      fieldId: 'F-001',
      acres: 10,
      machineId: 'M-HOE',
      configuredAttachmentId: 'row_hoe',
      status: 'complete',
      lastProgressTick: clock.ticks,
      effectData: undefined,
    } as unknown as WorkOrderState;
    const withFleet = {
      ...state,
      machinery: { ...state.machinery, machines: [machine] },
      workOrders: [order],
      ledger: { ...state.ledger, postings: [] },
    } as unknown as FarmState;
    expect(weedToolForOrder(withFleet, order)).toBe('hoe');
    const charges = weedCompletionCharges(withFleet, clock);
    expect(charges).toEqual([
      {
        orderId: 'WO-WEED-HOE',
        cents: WEED_TOOL_ECONOMICS.hoe.costCentsPerAcre * 10,
      },
    ]);
    expect(
      weedCompletionCharges(withFleet, {
        ...clock,
        ticks: clock.ticks + 1,
      }),
    ).toEqual(charges);
    const ladder = weedLadderCostOrdering();
    expect(ladder[0]).toBe('weeder');
    expect(ladder.at(-1)).toBe('herbicide');
    expect(scoutingVisibleResistance(0.2, 0.3)).toBeGreaterThan(0.2);
  });

  test('carryover decays at the advertised daily rate over four ticks', () => {
    const organicMatterPct = 3;
    const daily = Math.min(0.5, 0.02 + organicMatterPct * 0.006);
    let fourTicks = 0.8;
    for (let tick = 0; tick < 4; tick += 1) {
      fourTicks = decayHerbicideCarryover(fourTicks, organicMatterPct, 1 / 4);
    }
    expect(fourTicks).toBeCloseTo(0.8 * (1 - daily), 6);
    expect(decayHerbicideCarryover(0.8, organicMatterPct, 1)).toBeCloseTo(
      0.8 * (1 - daily),
      6,
    );
    expect(DEFAULT_HERBICIDE_CARRYOVER).toBe(0);
    expect(DEFAULT_WEED_SEEDBANK).toBeGreaterThan(0);
    const bare = advanceWeedSeedbank({
      current: DEFAULT_WEED_SEEDBANK,
      escaped: false,
      controlled: false,
      coverCrop: false,
      days: 1 / 4,
    });
    expect(bare).toBeGreaterThan(DEFAULT_WEED_SEEDBANK);
  });

  test('scouting and settlement name one deterministic crop profile', () => {
    const components = { weeds: 0.9, insects: 0.1, disease: 0.1 };
    expect(pestProfileForCrop('potato', components)?.id).toBe(
      'potato_late_blight',
    );
    const persisted = pestProfileForCrop('potato', components, {
      persistedProfileId: 'potato_pvy',
    });
    expect(persisted?.id).toBe('potato_pvy');
    expect(persisted?.provisional).toBe(true);
    expect(pestProfileForCrop('corn', components)?.id).toBe('waterhemp');
    expect(PEST_PROFILES['waterhemp']?.kind).toBe('weed');
  });
});
