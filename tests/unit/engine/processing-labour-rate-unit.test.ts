/** Regression: processing labour rates are cents per minute, never cents per hour. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  buildPostharvestLine,
  POSTHARVEST_LABOUR_CENTS_PER_MINUTE,
  POSTHARVEST_LINES,
  processHarvestLot,
} from '../../../src/farmbench/engine/postharvest.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  buildProcessingLine,
  PROCESSING_LINES,
  processValueAddedBatch,
  VALUE_ADDED_LABOUR_CENTS_PER_MINUTE,
} from '../../../src/farmbench/engine/value-added-processing.ts';
import { valueAddedToolEntries } from '../../../src/farmbench/tools/registry/value-added-processing.ts';

// @lat: [[unit-engine#Engine unit tests#processing-labour-rate-unit]]
const catalog = await loadCatalogBundle();

function wealthy(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    finance: { ...base.finance, cashCents: 100_000_000 },
  };
}

function withLot(
  state: FarmState,
  lot: { id: string; productId: string; quantity: number },
): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      { ...lot, unit: 'kg', valueCents: 100_000 },
    ],
  };
}

const KINDS = ['butter', 'cheese', 'curing', 'canning'] as const;
const ACCEPTED_INPUT: Record<(typeof KINDS)[number], string> = {
  butter: 'milk',
  cheese: 'milk',
  curing: 'meat',
  canning: 'potato',
};
const ACCEPTANCE_LABOUR_CENTS: Record<(typeof KINDS)[number], number> = {
  butter: 225,
  cheese: 450,
  curing: 550,
  canning: 350,
};

describe('processing labour rate unit', () => {
  test('one kilogram charges minutes times the per-minute band on every line', () => {
    for (const kind of KINDS) {
      const base = wealthy();
      const built = buildProcessingLine(base, kind, base.clock);
      if (!built.ok) throw new TypeError(`build failed: ${kind}`);
      const lotId = `LOT-UNIT-${kind}`;
      const state = withLot(built.state, {
        id: lotId,
        productId: ACCEPTED_INPUT[kind],
        quantity: 1,
      });
      const processed = processValueAddedBatch(
        state,
        built.data.id,
        lotId,
        state.clock,
      );
      expect(processed.ok).toBe(true);
      if (!processed.ok) throw new TypeError(`process failed: ${kind}`);
      const profile = PROCESSING_LINES[kind];
      const labourCents = ACCEPTANCE_LABOUR_CENTS[kind];
      expect(labourCents).toBe(
        profile.labourMinutesPerKg * VALUE_ADDED_LABOUR_CENTS_PER_MINUTE,
      );
      expect(processed.data.costCents).toBe(
        labourCents + Math.round(profile.energyCentsPerKg),
      );
      const postings = processed.state.ledger.postings;
      const memo = postings[postings.length - 1]?.memo ?? '';
      expect(memo).toContain(`labour ${labourCents}c`);
    }
  });

  test('post-harvest labour charges minutes on the labor account', () => {
    const base = wealthy();
    const built = buildPostharvestLine(base, 'wash_pack', base.clock);
    if (!built.ok) throw new TypeError('post-harvest build failed');
    const lineId = built.state.extendedSystems?.postharvest?.lines[0]?.id;
    if (lineId === undefined) throw new TypeError('missing post-harvest line');
    const lotId = 'LOT-WASH-10KG';
    const state = withLot(built.state, {
      id: lotId,
      productId: 'potato',
      quantity: 10,
    });
    const labourBefore = accountBalanceCents(state.ledger, 'labor');
    const processed = processHarvestLot(state, lotId, lineId, state.clock);
    expect(processed.ok).toBe(true);
    if (!processed.ok) throw new TypeError('post-harvest process failed');
    const expectedLabour =
      10 *
      POSTHARVEST_LINES.wash_pack.labourMinutesPerKg *
      POSTHARVEST_LABOUR_CENTS_PER_MINUTE;
    expect(expectedLabour).toBe(240);
    expect(
      accountBalanceCents(processed.state.ledger, 'labor') - labourBefore,
    ).toBe(expectedLabour);
  });

  test('a caller labourCents argument cannot lower the charge', () => {
    const base = wealthy();
    const built = buildProcessingLine(base, 'butter', base.clock);
    if (!built.ok) throw new TypeError('build failed');
    const lotId = 'LOT-CALLER-LABOUR';
    const state = withLot(built.state, {
      id: lotId,
      productId: 'milk',
      quantity: 1,
    });
    const entry = valueAddedToolEntries.find(
      (candidate) => candidate.tool.name === 'process_value_added_batch',
    );
    if (entry === undefined) {
      throw new TypeError('missing process_value_added_batch');
    }
    const result = entry.tool.invoke(state, {
      lineId: built.data.id,
      lotId,
      labourCents: 1,
      laborCents: 1,
    });
    expect(result.code).toBe('OK');
    const data = result.data as { costCents?: number };
    expect(data.costCents).toBe(485);
  });
});
