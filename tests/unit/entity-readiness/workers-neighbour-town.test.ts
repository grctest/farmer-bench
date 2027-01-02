/** Acceptance regressions for the neighbour-town (Milltown) findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  adjustNeighbourStanding,
  applyOverdueEquipmentLoanEvents,
  donationIntakeRemainingFor,
  resetFoodBankIntake,
  TOWN_PERMIT_BASE_FEE_CENTS,
} from '../../../src/farmbench/engine/community.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { FOOD_BANK_RECEIPT_WINDOW } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#workers-neighbour-town]]
const SEED = 'workers-neighbour-town';
const catalog = await loadCatalogBundle();
const TOWN_ID = 'neighbour-town';
const FOOD_BANK_ID = 'neighbour-foodbank';

function base(): FarmState {
  return buildStartingState(catalog);
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(
    state,
    name === 'donate' && args['actingAs'] === undefined
      ? { ...args, actingAs: 'W-owner' }
      : args,
    { seed: SEED },
  );
}

function townStanding(state: FarmState): number {
  return (
    state.neighbours?.find((entry) => entry.id === TOWN_ID)?.standing ?? -1
  );
}

describe('TWN-C1 - equipment lend/return cannot mint cash or standing', () => {
  const MACHINE = 'utility_tractor_75';

  test('positive: lend earns one fee, re-lend is refused, same-day return earns no standing', () => {
    const start = base();
    const lent = invoke('share_equipment', start, {
      neighbourId: TOWN_ID,
      machineId: MACHINE,
      direction: 'lend',
    });
    expect(lent.code).toBe('OK');
    const fee = Number(dataOf(lent)['feeCents']);
    expect(fee).toBeGreaterThan(0);
    const loanId = String(dataOf(lent)['loanId']);
    expect(lent.state.finance.cashCents).toBe(start.finance.cashCents + fee);

    const again = invoke('share_equipment', lent.state, {
      neighbourId: TOWN_ID,
      machineId: MACHINE,
      direction: 'lend',
    });
    expect(again.code).toBe('MACHINE_ON_LOAN');

    const returned = invoke('return_equipment', lent.state, { loanId });
    expect(returned.code).toBe('OK');
    expect(dataOf(returned)['standingGain']).toBe(0);
    expect(townStanding(returned.state)).toBe(townStanding(start));

    const cooling = invoke('share_equipment', returned.state, {
      neighbourId: TOWN_ID,
      machineId: MACHINE,
      direction: 'lend',
    });
    expect(cooling.code).toBe('LOAN_COOLDOWN');

    const secondReturn = invoke('return_equipment', returned.state, { loanId });
    expect(secondReturn.code).toBe('UNKNOWN_LOAN');
  });

  test('negative: an overdue loan docks standing once and raises a notice', () => {
    const start = base();
    const lent = invoke('share_equipment', start, {
      neighbourId: TOWN_ID,
      machineId: MACHINE,
      direction: 'lend',
    });
    const loanId = String(dataOf(lent)['loanId']);
    const overdueState: FarmState = {
      ...lent.state,
      extendedSystems: {
        ...lent.state.extendedSystems,
        communityEquipmentLoans:
          lent.state.extendedSystems?.communityEquipmentLoans?.map((loan) =>
            loan.id === loanId
              ? {
                  ...loan,
                  dueDay: 1,
                  yearIndex: 0,
                  startDay: 1,
                  startYearIndex: 0,
                }
              : loan,
          ) ?? [],
      },
    };
    const later = {
      ...overdueState.clock,
      day: 5,
      ticks: overdueState.clock.ticks + 20,
    };
    const before = townStanding(overdueState);
    const swept = applyOverdueEquipmentLoanEvents(overdueState, later);
    expect(townStanding(swept)).toBe(before - 2);
    expect(
      swept.notices?.some((notice) => notice.code === 'EQUIPMENT_LOAN_OVERDUE'),
    ).toBe(true);
    // Re-running the sweep cannot dock the same loan twice.
    const again = applyOverdueEquipmentLoanEvents(swept, later);
    expect(townStanding(again)).toBe(townStanding(swept));
  });
});

describe('TWN-M1 - town standing prices a real town service', () => {
  test('positive: pay_town_permit charges base fee times the terms multiplier', () => {
    const start = base();
    const fee = invoke('pay_town_permit', start, {
      neighbourId: TOWN_ID,
      actingAs: 'W-owner',
    });
    expect(fee.code).toBe('OK');
    expect(dataOf(fee)['termsMultiplier']).toBe(1);
    expect(dataOf(fee)['feeCents']).toBe(TOWN_PERMIT_BASE_FEE_CENTS);
    expect(fee.state.finance.cashCents).toBe(
      start.finance.cashCents - TOWN_PERMIT_BASE_FEE_CENTS,
    );

    const friendly: FarmState = {
      ...start,
      neighbours: start.neighbours?.map((neighbour) =>
        neighbour.id === TOWN_ID ? { ...neighbour, standing: 80 } : neighbour,
      ),
    };
    const discounted = invoke('pay_town_permit', friendly, {
      neighbourId: TOWN_ID,
      actingAs: 'W-owner',
    });
    expect(discounted.code).toBe('OK');
    expect(Number(dataOf(discounted)['feeCents'])).toBeLessThan(
      TOWN_PERMIT_BASE_FEE_CENTS,
    );
    expect(Number(dataOf(discounted)['feeCents'])).toBe(
      Math.round(TOWN_PERMIT_BASE_FEE_CENTS * 0.97),
    );
  });

  test('negative: a non-town neighbour is refused and a neutral town fee is byte-stable', () => {
    const start = base();
    const farm = invoke('pay_town_permit', start, {
      neighbourId: 'neighbour-hansen',
      actingAs: 'W-owner',
    });
    expect(farm.code).toBe('INVALID_COUNTERPARTY');
    expect(farm.state).toBe(start);

    const reported = invoke('get_reputation', start, {
      counterpartyId: `neighbour:${TOWN_ID}`,
    });
    expect(reported.code).toBe('OK');
    expect(dataOf(reported)['termsMultiplier']).toBe(1);
  });
});

describe('TWN-M2 - bare neighbour id resolves to the seeded neighbour record', () => {
  test('positive: bare id and prefixed id return the same standing band', () => {
    const start = base();
    const bare = invoke('get_reputation', start, { counterpartyId: TOWN_ID });
    const prefixed = invoke('get_reputation', start, {
      counterpartyId: `neighbour:${TOWN_ID}`,
    });
    expect(bare.code).toBe('OK');
    expect(dataOf(bare)['standing']).toBe(dataOf(prefixed)['standing']);
    expect(dataOf(bare)['band']).toBe(dataOf(prefixed)['band']);
    expect(dataOf(bare)['source']).toBe('community');
  });

  test('negative: an unknown id does not mutate state', () => {
    const start = base();
    const unknown = invoke('get_reputation', start, {
      counterpartyId: 'neighbour-nowhere',
    });
    expect(unknown.state).toBe(start);
  });
});

describe('TWN-M3 - donate accepts the productId alias', () => {
  function withSoundLot(state: FarmState): FarmState {
    return {
      ...state,
      inventory: [
        {
          id: 'L-TWN-CORN',
          productId: 'corn',
          quantity: 10,
          unit: 'bu',
          valueCents: 0,
          grade: 'Sample',
          origin: { herdId: 'H-TWN-TRACE', day: 1, yearIndex: 0 },
        },
      ],
    };
  }

  test('positive: productId donates and retires the lot', () => {
    const start = withSoundLot(base());
    const result = invoke('donate', start, {
      neighbourId: TOWN_ID,
      productId: 'corn',
      quantity: 2,
    });
    expect(result.code).toBe('OK');
    expect(result.state.inventory[0]?.quantity).toBe(8);
  });

  test('negative: an unknown productId mutates nothing', () => {
    const start = withSoundLot(base());
    const result = invoke('donate', start, {
      neighbourId: TOWN_ID,
      productId: 'not_a_crop',
      quantity: 2,
    });
    expect(result.code).toBe('INSUFFICIENT_INVENTORY');
    expect(result.state).toBe(start);
  });
});

describe('TWN-M4 - donation receipts are bounded', () => {
  test('positive: appending past the receipt window keeps the newest window and valid state', () => {
    const start = base();
    const receipts = Array.from(
      { length: FOOD_BANK_RECEIPT_WINDOW },
      (_, i) => ({
        transferId: `donation-old-${i}`,
        neighbourId: FOOD_BANK_ID,
        lotId: 'cash',
        yearIndex: 0,
        day: 1,
        standingGain: 0,
      }),
    );
    const intake = start.extendedSystems?.foodBank;
    const seeded: FarmState = {
      ...start,
      extendedSystems: {
        ...start.extendedSystems,
        foodBank: {
          dailyCapUnits: 1_000,
          remainingUnits: 1_000,
          resetYearIndex: 0,
          resetDay: 1,
          donationStandingPoints: {},
          donations: receipts,
          donationCount: FOOD_BANK_RECEIPT_WINDOW,
          ...(intake?.remainingUnitsByNeighbour === undefined
            ? {}
            : { remainingUnitsByNeighbour: intake.remainingUnitsByNeighbour }),
        },
      },
    };
    const result = invoke('donate', seeded, {
      neighbourId: FOOD_BANK_ID,
      amountCents: 100,
    });
    expect(result.code).toBe('OK');
    const donations = result.state.extendedSystems?.foodBank?.donations ?? [];
    expect(donations.length).toBe(FOOD_BANK_RECEIPT_WINDOW);
    expect(donations.at(-1)?.transferId).not.toBe('donation-old-0');
    expect(result.state.extendedSystems?.foodBank?.donationCount).toBe(
      FOOD_BANK_RECEIPT_WINDOW + 1,
    );
    assertStateInvariants(result.state);
  });
});

describe('TWN-M5 - observation exposes per-neighbour band and next tool', () => {
  test('positive: town row carries band and donate; complaint row carries respond_to_complaint', () => {
    const start = base();
    const observed = buildObservation(start);
    const row = (
      observed as unknown as {
        externalities?: { neighbours?: readonly Record<string, unknown>[] };
      }
    ).externalities?.neighbours?.find((entry) => entry['id'] === TOWN_ID);
    expect(row?.['band']).toBe('neutral');
    expect(row?.['nextEnablingTool']).toBe('donate');
    const block = (
      observed as unknown as {
        externalities?: { community?: Record<string, unknown> };
      }
    ).externalities?.community;
    expect(block?.['donationEnablingTool']).toBe('donate');

    const complained: FarmState = {
      ...start,
      neighbours: start.neighbours?.map((neighbour) =>
        neighbour.id === TOWN_ID ? { ...neighbour, complaints: 1 } : neighbour,
      ),
    };
    const afterComplaint = buildObservation(complained);
    const complaintRow = (
      afterComplaint as unknown as {
        externalities?: { neighbours?: readonly Record<string, unknown>[] };
      }
    ).externalities?.neighbours?.find((entry) => entry['id'] === TOWN_ID);
    expect(complaintRow?.['nextEnablingTool']).toBe('respond_to_complaint');
  });

  test('negative: an ineligible neighbour gets no donate hint', () => {
    const observed = buildObservation(base());
    const row = (
      observed as unknown as {
        externalities?: { neighbours?: readonly Record<string, unknown>[] };
      }
    ).externalities?.neighbours?.find(
      (entry) => entry['id'] === 'neighbour-creek',
    );
    expect(row?.['nextEnablingTool']).toBeUndefined();
  });
});

describe('TWN-L1 - the town and food bank keep separate daily windows', () => {
  test('positive: exhausting the town window leaves the food bank window intact', () => {
    const start = base();
    const donated = invoke('donate', start, {
      neighbourId: TOWN_ID,
      amountCents: 100_000,
    });
    expect(donated.code).toBe('OK');
    expect(donationIntakeRemainingFor(donated.state, TOWN_ID)).toBe(0);
    expect(donationIntakeRemainingFor(donated.state, FOOD_BANK_ID)).toBe(1_000);
    const food = invoke('donate', donated.state, {
      neighbourId: FOOD_BANK_ID,
      amountCents: 10_000,
    });
    expect(food.code).toBe('OK');
    expect(donationIntakeRemainingFor(food.state, FOOD_BANK_ID)).toBe(900);
  });

  test('negative: Night reset restores each outlet window', () => {
    const start = base();
    const donated = invoke('donate', start, {
      neighbourId: TOWN_ID,
      amountCents: 100_000,
    });
    const reset = resetFoodBankIntake(donated.state, {
      ...donated.state.clock,
      day: 2,
      ticks: donated.state.clock.ticks + 1,
    });
    const resetState: FarmState = {
      ...donated.state,
      extendedSystems: {
        ...donated.state.extendedSystems,
        foodBank: reset,
      },
    };
    expect(donationIntakeRemainingFor(resetState, TOWN_ID)).toBe(1_000);
    expect(donationIntakeRemainingFor(resetState, FOOD_BANK_ID)).toBe(1_000);
  });
});

describe('TWN-L2 - neighbour standing is coupled to its reputation mirror', () => {
  test('positive: a diverged mirror is rejected at the invariant hub', () => {
    const start = base();
    assertStateInvariants(start);
    const diverged: FarmState = {
      ...start,
      reputation: {
        ...start.reputation,
        counterparties: {
          ...start.reputation.counterparties,
          [`neighbour:${TOWN_ID}`]: {
            ...start.reputation.counterparties[`neighbour:${TOWN_ID}`],
            score: 40,
          },
        },
      } as FarmState['reputation'],
    };
    expect(() => assertStateInvariants(diverged)).toThrow(
      /does not match its reputation mirror/,
    );
  });

  test('negative: a zero-delta adjustment leaves both stores untouched', () => {
    const start = base();
    const next = adjustNeighbourStanding(
      start,
      TOWN_ID,
      0,
      start.clock,
      'no-op',
    );
    expect(townStanding(next)).toBe(townStanding(start));
    expect(next.reputation.counterparties[`neighbour:${TOWN_ID}`]?.score).toBe(
      start.reputation.counterparties[`neighbour:${TOWN_ID}`]?.score,
    );
  });
});

describe('TWN-L3 - a closed donation window is distinguishable from a full one', () => {
  test('positive: a night-phase donation reports PHASE_NOT_ALLOWED with end_phase', () => {
    const start = base();
    const night: FarmState = {
      ...start,
      clock: { ...start.clock, phase: 'night' },
    };
    const result = invoke('donate', night, {
      neighbourId: TOWN_ID,
      amountCents: 1_000,
    });
    expect(result.code).toBe('PHASE_NOT_ALLOWED');
    expect(dataOf(result)['enablingTool']).toBe('end_phase');
    expect(result.state).toBe(night);
  });

  test('negative: exceeding the intake cap still reports INTAKE_CAPACITY_EXCEEDED', () => {
    const start = base();
    const capped: FarmState = {
      ...start,
      extendedSystems: {
        ...start.extendedSystems,
        foodBank: {
          dailyCapUnits: 1_000,
          remainingUnits: 1,
          resetYearIndex: 0,
          resetDay: 1,
          donationStandingPoints: {},
          donations: [],
          donationCount: 0,
        },
      },
    };
    const result = invoke('donate', capped, {
      neighbourId: TOWN_ID,
      amountCents: 10_000,
    });
    expect(result.code).toBe('INTAKE_CAPACITY_EXCEEDED');
    expect(dataOf(result)['enablingTool']).toBe('advance_one_day');
  });
});

describe('TWN-M1 wiring - the new town service tool is registered and schema-valid', () => {
  test('positive: pay_town_permit is in the provider surface with a closed schema', () => {
    const tool = findTool('pay_town_permit');
    expect(tool).toBeDefined();
    expect(tool?.phase).toBe('M/A/E');
    if (tool !== undefined) {
      expect(tool.inputSchema?.['additionalProperties']).toBe(false);
    }
  });
});
