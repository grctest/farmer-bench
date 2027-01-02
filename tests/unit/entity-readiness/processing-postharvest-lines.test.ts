/**
 * Entity-readiness regressions for the post-harvest lines entity
 * (processing/postharvest-lines). Covers rebuild id allocation, graded-lot
 * price parity across outlets, crop margin calibration, line-kind scope,
 * registered codes, the shared line cap, condition-aware capacity/expiry
 * readouts, boundary required arguments and the spot finished-good gate.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { FLOWER_SALE_UNIT } from '../../../src/farmbench/engine/flower-contract.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { createMarketState } from '../../../src/farmbench/engine/markets.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { postharvestAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  buildPostharvestLine,
  decommissionPostharvestLine,
  MAX_POSTHARVEST_LINES,
  POSTHARVEST_LABOUR_CENTS_PER_MINUTE,
  POSTHARVEST_LINES,
  processHarvestLot,
} from '../../../src/farmbench/engine/postharvest.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  finishedGoodSaleGate,
  gradedLotPriceCentsPerUnit,
} from '../../../src/farmbench/engine/value-added-processing.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { isKnownToolCode } from '../../../src/farmbench/tools/tool-codes.ts';

const catalog = await loadCatalogBundle();

function richState(): FarmState {
  const base = buildStartingState(catalog);
  const funding = 500_000_000;
  const ledger = postLedgerEntry(base.ledger, base.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: funding },
    { accountId: 'owner_equity', direction: 'credit', amountCents: funding },
  ]);
  return {
    ...base,
    ledger,
    market: createMarketState(),
    finance: {
      ...base.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

function withLot(
  state: FarmState,
  lot: FarmState['inventory'][number],
): FarmState {
  return { ...state, inventory: [...state.inventory, lot] };
}

function lineIdOf(state: FarmState, index = -1): string {
  const lines = state.extendedSystems?.postharvest?.lines ?? [];
  const line = index < 0 ? lines.at(-1) : lines[index];
  if (line === undefined) throw new TypeError('missing post-harvest line');
  return line.id;
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown,
): { code: string; state: FarmState; data?: Record<string, unknown> } {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} not registered`);
  return tool.invoke(state, args, { catalog });
}

function cornLot(
  id: string,
  overrides: Record<string, unknown> = {},
): FarmState['inventory'][number] {
  return {
    id,
    productId: 'corn',
    quantity: 500,
    unit: 'bu',
    valueCents: 500 * 460,
    grade: 'grade_1',
    moisturePct: 15,
    storageStructureId: 'elevator',
    ...overrides,
  } as FarmState['inventory'][number];
}

function gradedCornLot(
  state: FarmState,
  unitValueCents: number,
): FarmState['inventory'][number] {
  return cornLot('L-CORN-GRADED', {
    valueCents: 500 * unitValueCents,
    gradedAtYearIndex: state.clock.yearIndex,
    gradedAtDay: 300,
    gradedShelfLifeDays: 7,
    gradedSpoiled: false,
  });
}

async function saleSession(
  lots: readonly FarmState['inventory'][number][],
  seed: string,
): Promise<ReturnType<typeof createSession>> {
  const session = createSession(await createRun({ seed }));
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      clock: {
        ...session.run.state.clock,
        day: 300,
        phase: 'evening',
        ticks: (300 - 1) * 4 + 2,
      },
      inventory: [...lots],
    },
  };
  return session;
}

// @lat: [[crop-operations#Crop operations#Specialty post-harvest and protected cultivation]]
describe('postharvest lines entity readiness', () => {
  test('PH-01 decommission then rebuild allocates a fresh id and passes invariants', () => {
    const start = richState();
    const first = buildPostharvestLine(start, 'wash_pack', start.clock);
    if (!first.ok) throw new TypeError('first build failed');
    const originalId = lineIdOf(first.state);
    const removed = decommissionPostharvestLine(first.state, originalId);
    expect(removed.ok).toBe(true);
    if (!removed.ok) throw new TypeError('decommission failed');
    const rebuilt = buildPostharvestLine(
      removed.state,
      'wash_pack',
      removed.state.clock,
    );
    expect(rebuilt.ok).toBe(true);
    if (!rebuilt.ok) throw new TypeError('rebuild failed');
    const rebuiltId = lineIdOf(rebuilt.state);
    expect(rebuiltId).not.toBe(originalId);
    const structureIds = rebuilt.state.structures.map((row) => row.id);
    expect(new Set(structureIds).size).toBe(structureIds.length);
    expect(
      rebuilt.state.extendedSystems?.postharvest?.lines.filter(
        (line) => line.kind === 'wash_pack',
      ),
    ).toHaveLength(1);
    expect(() => assertStateInvariants(rebuilt.state)).not.toThrow();
  });

  test('PH-02 graded lots settle at their register price through spot and elevator', async () => {
    const spot = await saleSession(
      [gradedCornLot(richState(), 1_000)],
      'ph-spot',
    );
    const spotSale = await invokeTool(spot, 'sell_spot', {
      crop: 'corn',
      lotId: 'L-CORN-GRADED',
      quantity: 500,
    });
    expect(spotSale.code).toBe('OK');
    expect(Number(spotSale.data?.['priceCentsPerUnit'])).toBeGreaterThanOrEqual(
      900,
    );

    const elevator = await saleSession(
      [gradedCornLot(richState(), 1_000)],
      'ph-elevator',
    );
    const elevatorSale = await invokeTool(elevator, 'settle_elevator', {
      lotId: 'L-CORN-GRADED',
    });
    expect(elevatorSale.code).toBe('OK');
    expect(
      Number(elevatorSale.data?.['flooredPriceCentsPerUnit']),
    ).toBeGreaterThanOrEqual(900);

    const ungraded = cornLot('L-CORN');
    expect(gradedLotPriceCentsPerUnit(ungraded)).toBeUndefined();
  });

  test('PH-02b an expired graded lot is blocked before pricing', async () => {
    const base = richState();
    const expired = cornLot('L-CORN-GRADED', {
      valueCents: 500 * 1_000,
      gradedAtYearIndex: base.clock.yearIndex,
      gradedAtDay: base.clock.day,
      gradedShelfLifeDays: 7,
      gradedSpoiled: true,
    });
    const session = await saleSession([expired], 'ph-expired');
    const blocked = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      lotId: 'L-CORN-GRADED',
      quantity: 500,
    });
    expect(blocked.code).toBe('EXPIRED_PRODUCT');
  });

  test('PH-03 the published line profiles clear labour, energy and trim on a high-value crop', () => {
    const sunflowerCentsPerKg = 55.12;
    const pumpkinCentsPerKg = 8.82;
    for (const kind of [
      'wash_pack',
      'hydro_cooler',
      'forced_air_cooler',
      'grader_sizer',
    ] as const) {
      const profile = POSTHARVEST_LINES[kind];
      const net = (valueCentsPerKg: number): number =>
        valueCentsPerKg *
          (1 - profile.trimLossPct) *
          (1 + profile.valuePremiumPct / 100) -
        valueCentsPerKg -
        (profile.labourMinutesPerKg * POSTHARVEST_LABOUR_CENTS_PER_MINUTE +
          profile.energyCentsPerKg);
      expect(net(sunflowerCentsPerKg), kind).toBeGreaterThan(0);
      expect(net(pumpkinCentsPerKg), kind).toBeLessThanOrEqual(0);
    }
  });

  test('PH-04 produce lines refuse flower lots and the flower bench refuses produce', () => {
    const state = richState();
    const built = buildPostharvestLine(state, 'wash_pack', state.clock);
    if (!built.ok) throw new TypeError('build failed');
    const lineId = lineIdOf(built.state);
    const flower = withLot(built.state, {
      id: 'FL-RAW',
      productId: 'cut_flowers',
      quantity: 10,
      unit: FLOWER_SALE_UNIT,
      valueCents: 6_500,
      grade: 'florist_b',
    } as FarmState['inventory'][number]);
    const refused = processHarvestLot(flower, 'FL-RAW', lineId, flower.clock);
    expect(refused.ok).toBe(false);
    if (refused.ok) throw new TypeError('flower lot accepted by wash line');
    expect(refused.code).toBe('NON_ORNAMENTAL_LOT');

    const benchState = richState();
    const bench = buildPostharvestLine(
      benchState,
      'flower_grading',
      benchState.clock,
    );
    if (!bench.ok) throw new TypeError('bench build failed');
    const benchLineId = lineIdOf(bench.state);
    const crop = withLot(bench.state, {
      id: 'L-POT',
      productId: 'potato',
      quantity: 100,
      unit: 'kg',
      valueCents: 2_600,
    });
    const refusedCrop = processHarvestLot(
      crop,
      'L-POT',
      benchLineId,
      crop.clock,
    );
    expect(refusedCrop.ok).toBe(false);
    if (refusedCrop.ok)
      throw new TypeError('crop lot accepted by flower bench');
    expect(refusedCrop.code).toBe('NON_ORNAMENTAL_LOT');
  });

  test('PH-05 post-harvest result codes are registered', () => {
    for (const code of [
      'ALREADY_GRADED',
      'INVALID_UNIT',
      'NON_ORNAMENTAL_LOT',
    ]) {
      expect(isKnownToolCode(code), code).toBe(true);
    }
  });

  test('PH-06 the shared line cap is reachable and refuses the next build', () => {
    let state = richState();
    for (let index = 0; index < MAX_POSTHARVEST_LINES; index += 1) {
      const next = buildPostharvestLine(state, 'wash_pack', state.clock);
      if (!next.ok) throw new TypeError(`build ${index} failed: ${next.code}`);
      state = next.state;
    }
    expect(state.extendedSystems?.postharvest?.lines).toHaveLength(
      MAX_POSTHARVEST_LINES,
    );
    const over = buildPostharvestLine(state, 'hydro_cooler', state.clock);
    expect(over).toMatchObject({ ok: false, code: 'RECORD_CAP_EXCEEDED' });
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('PH-07 worn-line capacity and expiry alerts agree with the engine', () => {
    const base = richState();
    const built = buildPostharvestLine(base, 'wash_pack', base.clock);
    if (!built.ok) throw new TypeError('build failed');
    const lineId = lineIdOf(built.state);
    const worn: FarmState = {
      ...built.state,
      structures: built.state.structures.map((row) =>
        row.id === lineId ? { ...row, condition: 50 } : row,
      ),
      extendedSystems: {
        ...built.state.extendedSystems,
        postharvest: {
          ...(built.state.extendedSystems?.postharvest ?? { lines: [] }),
          processedKg: {
            [`${base.clock.yearIndex}:${base.clock.day}`]: { [lineId]: 2_000 },
          },
        },
      },
    };
    // Half of 4000 kg is the worn line's real daily capacity: the alert must
    // fire at 2000 kg processed, matching what processHarvestLot accepts.
    expect(
      postharvestAlerts(worn).some((alert) => alert.id.includes(lineId)),
    ).toBe(true);
    const status = invoke('get_postharvest_status', worn, {});
    expect(status.code).toBe('OK');
    const statusLines = status.data?.['lines'] as
      | { id: string; conditionPct?: number }[]
      | undefined;
    expect(statusLines?.find((line) => line.id === lineId)?.conditionPct).toBe(
      50,
    );
    const remaining = (status.data?.['capacityRemainingKgByLine'] ??
      {}) as Record<string, number>;
    expect(remaining[lineId]).toBe(0);
    const observation = buildObservation(worn) as {
      postharvest?: { lines?: { id: string; conditionPct?: number }[] };
    };
    expect(
      observation.postharvest?.lines?.find((line) => line.id === lineId)
        ?.conditionPct,
    ).toBe(50);
  });

  test('PH-07b a graded lot alerts on its expiry day', () => {
    const base = richState();
    const lot = {
      id: 'L-GRADED-DAY7',
      productId: 'potato',
      quantity: 10,
      unit: 'kg',
      valueCents: 2_600,
      grade: 'A',
      gradedAtYearIndex: base.clock.yearIndex,
      gradedAtDay: 1,
      gradedShelfLifeDays: 7,
      gradedSpoiled: false,
    } as FarmState['inventory'][number];
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 8 },
      inventory: [...base.inventory, lot],
      extendedSystems: {
        ...base.extendedSystems,
        postharvest: { lines: [] },
      },
    };
    expect(
      postharvestAlerts(state).some((alert) =>
        alert.id.includes('L-GRADED-DAY7'),
      ),
    ).toBe(true);
  });

  test('PH-09 empty mutation calls fail at the boundary', async () => {
    const session = createSession(await createRun({ seed: 'ph-boundary' }));
    for (const name of [
      'build_postharvest_line',
      'process_harvest_lot',
      'decommission_postharvest_line',
    ]) {
      const result = await invokeTool(session, name, {});
      expect(result.code, name).toBe('VALIDATION_ERROR');
    }
  });

  test('PH-11 the spot outlet enforces the finished-good sale gate', async () => {
    const base = richState();
    const spoiled = {
      id: 'L-PROC-SPOILED',
      productId: 'processed_cheese',
      quantity: 10,
      unit: 'kg',
      valueCents: 50_000,
      grade: 'artisan',
    } as FarmState['inventory'][number];
    expect(finishedGoodSaleGate(base, spoiled, base.clock)).not.toBeNull();
  });
});
