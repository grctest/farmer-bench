import { describe, expect, test } from 'bun:test';
import { createRun } from '@bench/engine/facade.ts';
import { buildObservation } from '@bench/engine/observe.ts';
import { valueAddedObservation } from '@bench/engine/observe-alerts.ts';
import { effectiveShelfLifeDays } from '@bench/engine/value-added-processing.ts';
import type { FarmState } from '@bench/engine/state/types.ts';

const base = await createRun({ seed: 'backlog-agent3-observation' });

/** Patches finance while leaving the rest of the state untouched. */
function withFinance(
  state: FarmState,
  patch: Partial<FarmState['finance']>,
): FarmState {
  return { ...state, finance: { ...state.finance, ...patch } };
}

describe('payable wall with operating-line headroom', () => {
  test('an open line keeps the wall from being critical', () => {
    const state = withFinance(base.state, {
      cashCents: 0,
      operatingLineCents: 5_000_000,
      debtCents: 0,
    });
    const cashFlow = buildObservation(state).cashFlow;
    expect(cashFlow?.payableCents).toBeGreaterThan(0);
    expect(cashFlow?.critical).toBe(false);
  });

  test('a persisted lender ceiling caps the headroom and can still flag critical', () => {
    const state = withFinance(base.state, {
      cashCents: 0,
      operatingLineCents: 5_000_000,
      debtCents: 0,
    });
    const capped: FarmState = {
      ...state,
      programsState: {
        ...(state.programsState ?? { funds: {}, applications: [] }),
        funds: {
          ...(state.programsState?.funds ?? {}),
          [`lender_line_limit:${state.clock.yearIndex}:cents`]: 1_000,
        },
        applications: state.programsState?.applications ?? [],
      },
    };
    const cashFlow = buildObservation(capped).cashFlow;
    expect(cashFlow?.lineHeadroomCents).toBeLessThanOrEqual(1_000);
    expect(cashFlow?.critical).toBe(true);
  });
});

describe('value-added shelf life in observation', () => {
  test('a cool holding structure extends the published batch countdown', () => {
    const batch = {
      id: 'b1',
      lineId: 'l1',
      outputLotId: 'lot1',
      kind: 'canning',
      producedYearIndex: 0,
      producedDay: 1,
      shelfLifeDays: 10,
      spoiled: false,
    } as never;
    const valueAdded = { lines: [], batches: [batch] } as never;
    const cooled: FarmState = {
      ...base.state,
      inventory: [
        ...base.state.inventory,
        {
          id: 'lot1',
          productId: 'processed_canned',
          quantity: 1,
          unit: 'kg',
          valueCents: 100,
          storageStructureId: 's1',
        } as never,
      ],
      structures: [
        ...base.state.structures,
        {
          ...(base.state.structures[0] ?? { id: 's0' }),
          id: 's1',
          condition: 100,
          holdingTempC: 5,
        } as never,
      ],
    };
    expect(effectiveShelfLifeDays(cooled, batch)).toBe(15);
    const view = valueAddedObservation(valueAdded, cooled) as {
      batches: readonly { shelfLifeDays: number; daysToExpiry: number }[];
    };
    expect(view.batches[0]?.shelfLifeDays).toBe(15);
    expect(view.batches[0]?.daysToExpiry).toBe(15);
  });
});
