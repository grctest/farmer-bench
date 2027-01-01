/**
 * BR-10: one carcass basis for the two meat outlets. The processing-lot mint
 * and the processor payout must agree per bird at identical herd weight,
 * health and welfare, and a docked bird must take the same grade haircut in
 * both.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
// Imported before the registry on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#animals-broiler]]
const catalog = await loadCatalogBundle();
const SEED = 'animals-broiler-meat-basis';

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function broilerHerd(patch: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-BROILER',
    speciesId: 'broiler',
    head: 300,
    valueCents: 300 * 400,
    feedReserveKg: 100,
    feedReserveValueCents: 3_000,
    waterReserveL: 100,
    healthPct: 100,
    productUnits: 0,
    manureKg: 0,
    daysSinceBirth: 63,
    avgWeightKg: 3.5,
    conditionScore: 5,
    housing: 'confined',
    ...patch,
  } as HerdState;
}

function broilerState(herd: HerdState = broilerHerd()): FarmState {
  return { ...buildStartingState(catalog), livestock: [herd] };
}

function withHerd(
  state: FarmState,
  herdId: string,
  patch: Record<string, unknown>,
): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === herdId ? ({ ...herd, ...patch } as HerdState) : herd,
    ),
  };
}

describe('BR-10 one meat-chicken carcass basis', () => {
  test('process_livestock lot value and send_to_processing payout agree per bird', () => {
    const state = broilerState();
    const headCount = 10;
    const processed = invoke('process_livestock', state, {
      herdId: 'H-BROILER',
      headCount,
      product: 'meat-chicken',
    });
    expect(processed.code).toBe('OK');
    const lot = processed.state.inventory.find(
      (candidate) =>
        candidate.productId === 'meat-chicken' &&
        candidate.processingQuality !== undefined,
    );
    if (lot === undefined) throw new Error('missing processed lot');
    const sent = invoke('send_to_processing', state, {
      species: 'broiler',
      herdId: 'H-BROILER',
      headCount,
      pickupDay: state.clock.day,
    });
    expect(sent.code).toBe('OK');
    const basePayoutCents = (sent.data as { basePayoutCents: number })
      .basePayoutCents;
    expect(
      Math.abs(lot.valueCents - basePayoutCents) / headCount,
    ).toBeLessThanOrEqual(1);
  });

  test('a diseased low-welfare bird takes the processing grade in both outlets', () => {
    const state = broilerState(broilerHerd({ healthPct: 45 }));
    const treated = withHerd(state, 'H-BROILER', {
      disease: {
        pathogen: 'respiratory',
        severity: 0.5,
        daysRemaining: 10,
        quarantined: false,
      },
    });
    const processed = invoke('process_livestock', treated, {
      herdId: 'H-BROILER',
      headCount: 5,
      product: 'meat-chicken',
    });
    expect(processed.code).toBe('OK');
    const lot = processed.state.inventory.find(
      (candidate) =>
        candidate.productId === 'meat-chicken' &&
        candidate.processingQuality !== undefined,
    );
    expect(lot?.grade).toBe('processing');
    const sent = invoke('send_to_processing', treated, {
      species: 'broiler',
      herdId: 'H-BROILER',
      headCount: 5,
      pickupDay: treated.clock.day,
    });
    expect(sent.code).toBe('OK');
    expect((sent.data as { payoutBasis: string }).payoutBasis).toContain(
      'processing',
    );
  });

  test('a processor pickup from an immature broiler flock is refused', () => {
    const immature = broilerState(
      broilerHerd({ daysSinceBirth: 10, avgWeightKg: 0.4 }),
    );
    const withLot: FarmState = {
      ...immature,
      inventory: [
        ...immature.inventory,
        {
          id: 'L-MEAT-PICKUP',
          productId: 'meat-chicken',
          quantity: 10,
          unit: 'lb',
          valueCents: 5_000,
        },
      ],
    };
    const args = {
      product: 'meat-chicken',
      quantity: 10,
      head: 1,
      channel: 'processor',
      schedulePickup: true,
      pickupDay: withLot.clock.day + 2,
    };
    // A booked pickup removes live head, so the maturity gate applies.
    expect(invoke('sell_product', withLot, args).code).toBe('IMMATURE_BATCH');
    expect(
      invoke('sell_product', { ...withLot, livestock: [broilerHerd()] }, args)
        .code,
    ).not.toBe('IMMATURE_BATCH');
  });

  test('the probe keeps tool arg validation on this import graph', () => {
    const tool = findTool('send_to_processing');
    if (tool === undefined) throw new Error('missing send_to_processing');
    expect(
      validateToolArgs(tool, { species: 'broiler', headCount: 1 }),
    ).toBeDefined();
  });
});
