/**
 * Graded-lot expiry: one dated authority across the Night write-down, the
 * processing intake, spot settlement and the elevator ticket.
 *
 * Regression for WP-D02: a `-GRADED` lot stamped spoiled (or simply past its
 * dated shelf life) must never mint a fresh finished lot or settle cash, and
 * every refusal must leave the lot untouched and name its disposal tool.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { sellSpotLot } from '../../../src/farmbench/engine/markets.ts';
import {
  advancePostharvestNight,
  buildPostharvestLine,
  POSTHARVEST_GRADED_SHELF_LIFE_DAYS,
  processHarvestLot,
} from '../../../src/farmbench/engine/postharvest.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  buildProcessingLine,
  gradedLotExpired,
  gradedLotExpiryDay,
  gradedLotSaleGate,
  processValueAddedBatch,
} from '../../../src/farmbench/engine/value-added-processing.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#graded-lot-expiry]]
const catalog = await loadCatalogBundle();
const SEED = 'graded-lot-expiry';

/** One graded lot plus its dated stamps, structurally matching the seam. */
type GradedLot = FarmState['inventory'][number] & {
  readonly gradedAtYearIndex?: number;
  readonly gradedAtDay?: number;
  readonly gradedShelfLifeDays?: number;
  readonly gradedSpoiled?: boolean;
};

function wealthy(): FarmState {
  const base = buildStartingState(catalog);
  return { ...base, finance: { ...base.finance, cashCents: 100_000_000 } };
}

function gradedLot(
  state: FarmState,
  overrides: Partial<GradedLot> = {},
): GradedLot {
  return {
    id: 'LOT-GRADED-PRODUCE',
    productId: 'sugar_beet',
    quantity: 100,
    unit: 'kg',
    valueCents: 300_000,
    grade: 'A',
    gradedAtYearIndex: state.clock.yearIndex,
    gradedAtDay: state.clock.day,
    gradedShelfLifeDays: POSTHARVEST_GRADED_SHELF_LIFE_DAYS,
    gradedSpoiled: false,
    ...overrides,
  } as GradedLot;
}

function withLot(
  state: FarmState,
  lot: FarmState['inventory'][number],
): FarmState {
  return {
    ...state,
    inventory: [
      lot,
      ...state.inventory.filter((candidate) => candidate.id !== lot.id),
    ],
  };
}

function invoke(name: string, state: FarmState, args: unknown) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function canningLine(state: FarmState): { state: FarmState; lineId: string } {
  const built = buildProcessingLine(state, 'canning', state.clock);
  if (!built.ok) throw new TypeError('canning line build failed');
  return { state: built.state, lineId: built.data.id };
}

describe('graded-lot expiry', () => {
  test('a fresh graded lot still processes and sells at spot', () => {
    const base = wealthy();
    const { state: lined, lineId } = canningLine(base);
    const lot = gradedLot(lined);
    const state = withLot(lined, lot);

    const processed = processValueAddedBatch(
      state,
      lineId,
      lot.id,
      state.clock,
    );
    expect(processed.ok).toBe(true);
    if (!processed.ok) throw new TypeError('fresh graded lot refused');
    expect(
      processed.state.inventory.some((candidate) =>
        candidate.id.startsWith('VAL-LOT-'),
      ),
    ).toBe(true);

    const sale = sellSpotLot(
      state,
      lot.id,
      'sugar_beet',
      10,
      1_200,
      state.clock,
    );
    expect(sale.revenueCents).toBeGreaterThan(0);
    expect(
      sale.state.inventory.find((candidate) => candidate.id === lot.id)
        ?.quantity,
    ).toBe(90);
  });

  test('processing refuses a spoiled graded lot without consuming it', () => {
    const base = wealthy();
    const { state: lined, lineId } = canningLine(base);
    const lot = gradedLot(lined, { gradedSpoiled: true });
    const state = withLot(lined, lot);
    const cashBefore = state.finance.cashCents;

    const result = processValueAddedBatch(state, lineId, lot.id, state.clock);

    expect(result).toEqual({ ok: false, code: 'EXPIRED_PRODUCT' });
    expect(state.inventory.find((candidate) => candidate.id === lot.id)).toBe(
      lot,
    );
    expect(state.extendedSystems?.valueAdded?.batches ?? []).toHaveLength(0);
    expect(state.finance.cashCents).toBe(cashBefore);

    const toolResult = invoke('process_value_added_batch', state, {
      lineId,
      lotId: lot.id,
    });
    expect(toolResult.code).toBe('EXPIRED_PRODUCT');
    expect(toolResult.data).toMatchObject({
      enablingTool: 'dispose_expired_finished_good',
    });
    expect(toolResult.state).toBe(state);
  });

  test('a graded lot past its dated shelf life is refused before the Night stamp', () => {
    const base = wealthy();
    const { state: lined, lineId } = canningLine(base);
    const clock = { ...lined.clock, day: 30 };
    const lot = gradedLot(lined, {
      gradedAtYearIndex: clock.yearIndex,
      gradedAtDay: clock.day - POSTHARVEST_GRADED_SHELF_LIFE_DAYS,
      gradedSpoiled: false,
    });
    const state = { ...withLot(lined, lot), clock };
    const expiry = gradedLotExpiryDay(lot);
    if (expiry === undefined) throw new TypeError('dated lot has no expiry');
    expect(gradedLotExpired(lot, expiry - 1)).toBe(false);
    expect(gradedLotExpired(lot, expiry)).toBe(true);

    const result = processValueAddedBatch(state, lineId, lot.id, clock);

    expect(result).toEqual({ ok: false, code: 'EXPIRED_PRODUCT' });
    expect(state.inventory.find((candidate) => candidate.id === lot.id)).toBe(
      lot,
    );
  });

  test('the Night write-down and the sale gate share one expiry boundary', () => {
    const base = wealthy();
    const lot = gradedLot(base, { gradedAtDay: 10 });
    const state = withLot(base, lot);
    const expiry = gradedLotExpiryDay(lot);
    if (expiry === undefined) throw new TypeError('dated lot has no expiry');

    const dayBefore = { ...state.clock, day: 16 };
    const fresh = advancePostharvestNight(state, dayBefore);
    const freshLot = fresh.inventory.find(
      (candidate) => candidate.id === lot.id,
    ) as GradedLot | undefined;
    if (freshLot === undefined) throw new TypeError('graded lot disappeared');
    expect(freshLot.gradedSpoiled).not.toBe(true);
    expect(gradedLotSaleGate(fresh, freshLot, dayBefore)).toBeNull();

    const expiryDay = { ...state.clock, day: 17 };
    const spoiled = advancePostharvestNight(state, expiryDay);
    const spoiledLot = spoiled.inventory.find(
      (candidate) => candidate.id === lot.id,
    ) as GradedLot | undefined;
    if (spoiledLot === undefined) throw new TypeError('graded lot disappeared');
    expect(spoiledLot.gradedSpoiled).toBe(true);
    expect(gradedLotSaleGate(spoiled, spoiledLot, expiryDay)).toBe(
      'EXPIRED_PRODUCT',
    );
  });

  test('a pledged lot cannot be processed into an unpledged finished lot', () => {
    const base = wealthy();
    const canning = canningLine(base);
    const lot = gradedLot(canning.state);
    const pledged: FarmState = {
      ...withLot(canning.state, lot),
      programsState: {
        ...canning.state.programsState,
        applications: [
          ...(canning.state.programsState?.applications ?? []),
          `collateral_pledge:${lot.id}`,
        ],
        funds: canning.state.programsState?.funds ?? {},
      },
    };
    expect(
      processValueAddedBatch(pledged, canning.lineId, lot.id, pledged.clock),
    ).toEqual({ ok: false, code: 'SALE_REQUIRES_LIEN_RELEASE' });

    const built = buildPostharvestLine(base, 'wash_pack', base.clock);
    if (!built.ok) throw new TypeError('post-harvest build failed');
    const lineId = built.state.extendedSystems?.postharvest?.lines[0]?.id;
    if (lineId === undefined) throw new TypeError('missing post-harvest line');
    const raw = {
      id: 'LOT-PLEDGED-RAW',
      productId: 'potato',
      quantity: 100,
      unit: 'kg',
      valueCents: 100_000,
    } as FarmState['inventory'][number];
    const rawState = withLot(built.state, raw);
    const pledgedRaw: FarmState = {
      ...rawState,
      programsState: {
        ...rawState.programsState,
        applications: [
          ...(rawState.programsState?.applications ?? []),
          `collateral_pledge:${raw.id}`,
        ],
        funds: rawState.programsState?.funds ?? {},
      },
    };
    expect(
      processHarvestLot(pledgedRaw, raw.id, lineId, pledgedRaw.clock),
    ).toEqual({ ok: false, code: 'SALE_REQUIRES_LIEN_RELEASE' });
    expect(
      pledgedRaw.inventory.find((candidate) => candidate.id === raw.id),
    ).toBe(raw);
  });

  test('the graded stamps minted by the post-harvest line drive that same clock', () => {
    const base = wealthy();
    const built = buildPostharvestLine(base, 'wash_pack', base.clock);
    if (!built.ok) throw new TypeError('post-harvest build failed');
    const lineId = built.state.extendedSystems?.postharvest?.lines[0]?.id;
    if (lineId === undefined) throw new TypeError('missing post-harvest line');
    const raw = {
      id: 'LOT-RAW-POTATO',
      productId: 'potato',
      quantity: 100,
      unit: 'kg',
      valueCents: 100_000,
    } as FarmState['inventory'][number];
    const state = withLot(built.state, raw);

    const processed = processHarvestLot(state, raw.id, lineId, state.clock);
    if (!processed.ok) throw new TypeError('post-harvest process failed');
    const gradedId = processed.lotId;
    if (gradedId === undefined) throw new TypeError('no graded lot id');
    const graded = processed.state.inventory.find(
      (candidate) => candidate.id === gradedId,
    ) as GradedLot | undefined;
    if (graded === undefined) throw new TypeError('graded lot missing');
    expect(graded.gradedShelfLifeDays).toBe(POSTHARVEST_GRADED_SHELF_LIFE_DAYS);
    expect(gradedLotExpiryDay(graded)).toBeDefined();
    expect(gradedLotSaleGate(processed.state, graded, state.clock)).toBeNull();

    const expiry = gradedLotExpiryDay(graded);
    if (expiry === undefined) throw new TypeError('graded lot has no expiry');
    const expiryClock = {
      ...state.clock,
      day: expiry - state.clock.yearIndex * 365,
    };
    const spoiled = advancePostharvestNight(processed.state, expiryClock);
    const spoiledLot = spoiled.inventory.find(
      (candidate) => candidate.id === gradedId,
    ) as GradedLot | undefined;
    if (spoiledLot === undefined) throw new TypeError('graded lot missing');
    expect(gradedLotSaleGate(spoiled, spoiledLot, expiryClock)).toBe(
      'EXPIRED_PRODUCT',
    );
  });

  test('spot settlement refuses a spoiled graded lot, names disposal and keeps it', () => {
    const base = wealthy();
    const lot = gradedLot(base, { gradedSpoiled: true });
    const state = withLot(base, lot);
    const cashBefore = state.finance.cashCents;

    expect(() => sellSpotLot(state, lot.id, 'sugar_beet', 10, 1_200)).toThrow(
      /EXPIRED_PRODUCT.*dispose_expired_finished_good/,
    );

    expect(state.finance.cashCents).toBe(cashBefore);
    expect(state.inventory.find((candidate) => candidate.id === lot.id)).toBe(
      lot,
    );
  });

  test('spot settlement reads the dated stamp before the Night pass', () => {
    const base = wealthy();
    const clock = { ...base.clock, day: 30 };
    const lot = gradedLot(base, {
      gradedAtYearIndex: clock.yearIndex,
      gradedAtDay: clock.day - POSTHARVEST_GRADED_SHELF_LIFE_DAYS,
      gradedSpoiled: false,
    });
    const state = { ...withLot(base, lot), clock };

    expect(() =>
      sellSpotLot(state, lot.id, 'sugar_beet', 10, 1_200, clock),
    ).toThrow(/EXPIRED_PRODUCT.*dispose_expired_finished_good/);
  });

  test('the elevator ticket refuses a spoiled graded lot and names disposal', () => {
    const base = wealthy();
    const lot = gradedLot(base, {
      gradedSpoiled: true,
      storageStructureId: 'elevator',
    });
    const state = withLot(base, lot);
    const cashBefore = state.finance.cashCents;

    const result = invoke('settle_elevator', state, { lotId: lot.id });

    expect(result.code).toBe('EXPIRED_PRODUCT');
    expect(result.data).toMatchObject({
      lotId: lot.id,
      enablingTool: 'dispose_expired_finished_good',
    });
    expect(result.state).toBe(state);
    expect(state.finance.cashCents).toBe(cashBefore);
    expect(state.inventory.find((candidate) => candidate.id === lot.id)).toBe(
      lot,
    );
  });

  test('the named disposal tool removes the expired graded lot', () => {
    const base = wealthy();
    const lot = gradedLot(base, { gradedSpoiled: true });
    const state = withLot(base, lot);
    const cashBefore = state.finance.cashCents;

    const disposal = invoke('dispose_expired_finished_good', state, {
      lotId: lot.id,
    });

    expect(disposal.code).toBe('OK');
    expect(
      disposal.state.inventory.some((candidate) => candidate.id === lot.id),
    ).toBe(false);
    expect(disposal.state.finance.cashCents).toBeLessThan(cashBefore);
  });

  test('the named disposal tool also clears a lot refused only by its dated stamp', () => {
    const base = wealthy();
    const clock = { ...base.clock, day: 30 };
    const lot = gradedLot(base, {
      gradedAtYearIndex: clock.yearIndex,
      gradedAtDay: clock.day - POSTHARVEST_GRADED_SHELF_LIFE_DAYS,
      gradedSpoiled: false,
    });
    const state = { ...withLot(base, lot), clock };

    const disposal = invoke('dispose_expired_finished_good', state, {
      lotId: lot.id,
    });

    expect(disposal.code).toBe('OK');
    expect(
      disposal.state.inventory.some((candidate) => candidate.id === lot.id),
    ).toBe(false);
  });
});
