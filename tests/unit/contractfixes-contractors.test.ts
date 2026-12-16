/** Deduped acceptance regressions for contractor, lender and residue-lab fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import {
  CONTRACTOR_BOOKING_KIND,
  settleDueContractorBookings,
} from '../../src/farmbench/engine/coop-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  ScheduledItemState,
} from '../../src/farmbench/engine/state/types.ts';
import { manageApiaryContracts } from '../../src/farmbench/tools/livestock/registry-apiary-contracts.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#contractfixes-contractors]]
const catalog = await loadCatalogBundle();
const SEED = 'contractfixes-contractors';

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { code: string; state: FarmState; data: unknown } {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED }) as {
    code: string;
    state: FarmState;
    data: unknown;
  };
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function booking(
  service: string,
  fieldId: string,
  overrides: Partial<ScheduledItemState> = {},
): ScheduledItemState {
  return {
    id: `CONTRACTOR-${service}-100-1`,
    kind: CONTRACTOR_BOOKING_KIND,
    productId: service,
    supplierId: fieldId,
    quantity: 4,
    unit: 'crew-days',
    amountCents: 4_000,
    dueDay: 100,
    dueYearIndex: 0,
    ...overrides,
  };
}

describe('contractfixes: contractor booking safety', () => {
  test('fractional acres are rejected at the hire boundary with no booking', () => {
    const state = base();
    const field = state.fields.find(
      (candidate) => candidate.energyUse === undefined,
    );
    expect(field).toBeDefined();
    const fractional = invoke('hire_contractor', state, {
      service: 'till',
      fieldId: field?.id,
      acres: 10.5,
      bookOnly: true,
      startDay: 60,
    });
    expect(fractional.code).toBe('VALIDATION_ERROR');
    expect(fractional.state.scheduled.length).toBe(state.scheduled.length);
    expect(fractional.state.finance.cashCents).toBe(state.finance.cashCents);
  });

  test('an immature booked harvest defers without charging the full cost', () => {
    const state = base();
    const fieldId = state.fields[0]?.id ?? '';
    const due = { ...state, scheduled: [booking('combine_harvest', fieldId)] };
    const clock = clockAtTick(400);
    const next = settleDueContractorBookings(due, clock, SEED, {
      crops: catalog.crops,
    });
    expect(next.finance.cashCents).toBeLessThanOrEqual(due.finance.cashCents);
    expect(
      next.notices.some(
        (notice) => notice.code === 'CONTRACTOR_CROP_NOT_MATURE',
      ),
    ).toBe(true);
    assertStateInvariants(next);
  });

  test('a booked spray with no matching spray_field applies no crop effect', () => {
    const state = base();
    const fieldId = state.fields[0]?.id ?? '';
    const due = { ...state, scheduled: [booking('spraying', fieldId)] };
    const clock = clockAtTick(400);
    const next = settleDueContractorBookings(due, clock, SEED, {
      crops: catalog.crops,
    });
    expect(next.fields).toEqual(due.fields);
    expect(next.finance.cashCents).toBeLessThan(due.finance.cashCents);
    expect(next.finance.cashCents).toBeGreaterThan(
      due.finance.cashCents - 4_000,
    );
    assertStateInvariants(next);
  });

  test('an in-bloom pollination offer is observation-only and cannot corrupt state', () => {
    const state = base();
    const atDay: FarmState = {
      ...state,
      clock: {
        ...state.clock,
        day: 100,
        ticks: 99 * 4,
        phase: 'night',
      },
      apiary: [
        {
          colony: {
            id: 'B-CF',
            healthPct: 100,
            population: 10_000,
            honeyKg: 5,
            miteLevel: 0.1,
          },
          valueCents: 10_000,
        },
      ],
      fields: state.fields.map((field) => {
        const { cropStand: _cleared, ...withoutStand } = field;
        return withoutStand;
      }),
    };
    const offers = manageApiaryContracts(
      atDay,
      { action: 'offers' },
      {
        catalog,
        seed: SEED,
      },
    );
    expect(offers.code).toBe('OK');
    const offer = (
      dataOf(offers)['offers'] as Array<Record<string, unknown>>
    )[0];
    expect(offer?.['observationOnly']).toBe(true);
    const accepted = manageApiaryContracts(
      atDay,
      { action: 'accept_contract', offerId: offer?.['offerId'], hiveCount: 1 },
      { catalog, seed: SEED },
    );
    expect(accepted.code).toBe('POLLINATION_WINDOW_ELAPSED');
    expect(accepted.state.apiaryContracts).toBeUndefined();
    expect(() => assertStateInvariants(accepted.state)).not.toThrow();
  });
});

describe('contractfixes: residue-lab and lender services', () => {
  test('the residue-lab service is invocable, idempotent, and non-forgeable', () => {
    const starter = base();
    const lot = {
      id: 'LOT-CF-MILK',
      productId: 'milk',
      quantity: 10,
      unit: 'lb',
      valueCents: 4_200,
      origin: { herdId: 'H-CF', day: 1, yearIndex: 0 },
    };
    const state: FarmState = {
      ...starter,
      inventory: [...starter.inventory, lot],
    };
    const result = invoke('run_residue_test', state, {
      lotId: lot?.id,
      testKind: 'antibiotic-screen',
      passed: true,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['feePosted']).toBe(true);
    expect(dataOf(result)['ignoredArgs']).toContain('passed');
    const again = invoke('run_residue_test', result.state, {
      lotId: lot?.id,
      testKind: 'antibiotic-screen',
    });
    expect(dataOf(again)['alreadyTested']).toBe(true);
    expect(again.state.ledger.postings.length).toBe(
      result.state.ledger.postings.length,
    );
    assertStateInvariants(again.state);
  });

  test('a name-only lender projection cannot satisfy the package gate', () => {
    const state = base();
    const result = invoke('file_lender_package', state, {
      documents: ['cash_flow_projection'],
    });
    expect(result.code).not.toBe('OK');
    expect(result.state).toBe(state);
  });

  test('a supplier hold cannot be cleared without a reinstatement cause', () => {
    const state: FarmState = {
      ...base(),
      programsState: {
        applications: [
          ...(base().programsState?.applications ?? []),
          'supplier_hold:SUP-1',
        ],
        funds: base().programsState?.funds ?? {},
      },
    };
    const cleared = invoke('clear_supplier_hold', state, {
      supplierId: 'SUP-1',
    });
    expect(cleared.code).not.toBe('OK');
    expect(cleared.state.programsState?.applications ?? []).toContain(
      'supplier_hold:SUP-1',
    );
  });
});
