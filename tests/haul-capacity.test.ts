import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import {
  logisticsToolEntries,
  rankHaulDestinations,
  remainingReceivingBu,
} from '../src/farmbench/tools/registry/logistics.ts';

// @lat: [[unit-root#Top-level tests#haul-capacity]]
const catalog = await loadCatalogBundle();
const SEED = 'haul-capacity';
const context = { catalog, seed: SEED };

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function withBooking(
  state: FarmState,
  dest: string,
  quantity: number,
): FarmState {
  return {
    ...state,
    scheduled: [
      ...state.scheduled,
      {
        id: `DELIVERY-CAP-${dest}-${quantity}`,
        kind: 'delivery',
        dueDay: state.clock.day,
        dueYearIndex: state.clock.yearIndex,
        amountCents: null,
        productId: dest,
        quantity,
        unit: 'bu',
      },
    ],
  };
}

function scheduleDelivery(state: FarmState, args: unknown) {
  const entry = logisticsToolEntries.find(
    (candidate) => candidate.tool.name === 'schedule_delivery',
  );
  if (entry === undefined) throw new Error('missing schedule_delivery tool');
  return entry.tool.invoke(state, args, context);
}

describe('haul receiver capacity filtering', () => {
  test('a receiver without room to cover the load is excluded from ranking', () => {
    const base = baseState();
    const full = withBooking(base, 'spot_elevator', 5000);
    expect(remainingReceivingBu(full, 'spot_elevator', catalog)).toBe(0);

    const ranked = rankHaulDestinations(full, context, 'corn', 100, 15);
    expect(ranked.map((offer) => offer.buyerId)).not.toContain('spot_elevator');
    expect(ranked.map((offer) => offer.buyerId)).toContain('coop_contract');
    expect(ranked.length).toBeGreaterThan(0);
  });

  test('a receiver with exactly enough headroom stays but one bushel short is dropped', () => {
    const base = baseState();
    const nearlyFull = withBooking(base, 'spot_elevator', 4950);
    expect(remainingReceivingBu(nearlyFull, 'spot_elevator', catalog)).toBe(50);
    expect(
      rankHaulDestinations(nearlyFull, context, 'corn', 50, 15).map(
        (offer) => offer.buyerId,
      ),
    ).toContain('spot_elevator');
    expect(
      rankHaulDestinations(nearlyFull, context, 'corn', 51, 15).map(
        (offer) => offer.buyerId,
      ),
    ).not.toContain('spot_elevator');
  });

  test('filtering is deterministic for the same state and catalog', () => {
    const base = baseState();
    const pressured = withBooking(base, 'spot_elevator', 5000);
    const first = rankHaulDestinations(pressured, context, 'corn', 100, 15);
    const second = rankHaulDestinations(pressured, context, 'corn', 100, 15);
    expect(second).toEqual(first);

    const open = rankHaulDestinations(base, context, 'corn', 100, 15);
    expect(open.map((offer) => offer.buyerId)).toContain('spot_elevator');
    expect(rankHaulDestinations(base, context, 'corn', 100, 15)).toEqual(open);
  });

  test('SLOT_FULL stays authoritative when an over-capacity booking is requested', () => {
    const base = baseState();
    const full = withBooking(base, 'spot_elevator', 5000);
    const result = scheduleDelivery(full, {
      dest: 'spot_elevator',
      bushels: 1,
      deliveryDay: full.clock.day,
    });
    expect(result.code).toBe('SLOT_FULL');
    expect(result.state).toBe(full);
    expect((result.data as { capacityBu: number }).capacityBu).toBe(5000);
  });
});
