/** Acceptance regressions for the neighbour-farmer entity-readiness fixes (NF-01..NF-15). */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  applyOverdueEquipmentLoanEvents,
  communityReport,
  neighbourIsDriftExposed,
  neighbourLenderMachines,
  neighbourNotificationActive,
  OVERDUE_EQUIPMENT_LOAN_STANDING_DELTA,
} from '../../../src/farmbench/engine/community.ts';
import { createCompetitorArenaState } from '../../../src/farmbench/engine/competitor-arena.ts';
import { counterpartyKind } from '../../../src/farmbench/engine/negotiation.ts';
import { capacityResourcesForState } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { TOOL_ARG_KEYS_BY_NAME } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const SEED = 'workers-neighbour-farmer-impl';
const HANSEN = 'neighbour-hansen';

// @lat: [[unit-entity-readiness#Entity readiness tests#workers-neighbour-farmer]]

function starter(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
): ToolInvocationResult {
  const found = findTool(name);
  if (found === undefined) throw new Error(`missing tool ${name}`);
  return found.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return (result as { data: unknown }).data as Record<string, unknown>;
}

function hansen(state: FarmState) {
  const neighbour = state.neighbours?.find((entry) => entry.id === HANSEN);
  if (neighbour === undefined) throw new Error('missing Hansen neighbour');
  return neighbour;
}

function withStanding(state: FarmState, standing: number): FarmState {
  return {
    ...state,
    neighbours: (state.neighbours ?? []).map((neighbour) =>
      neighbour.id === HANSEN ? { ...neighbour, standing } : neighbour,
    ),
  };
}

function withCornLot(state: FarmState, quantity = 100): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-NFIMPL-CORN',
        productId: 'corn',
        quantity,
        unit: 'bu',
        valueCents: quantity * 500,
        grade: 'US No. 1',
        origin: { herdId: 'H-NFIMPL-TRACE', day: 1, yearIndex: 0 },
      },
    ],
  };
}

describe('NF-03 - neighbour is a classified counterparty', () => {
  test('get_reputation reports neighbour_farm and keeps food_bank intact', () => {
    const report = invoke('get_reputation', starter(), {
      counterpartyId: `neighbour:${HANSEN}`,
    });
    expect(report.code).toBe('OK');
    expect(dataOf(report)['counterpartyKind']).toBe('neighbour_farm');
    expect(dataOf(report)['donationClass']).toBe('ineligible');
    expect(counterpartyKind(`neighbour:${HANSEN}`)).toBe('neighbour_farm');
    expect(counterpartyKind('npc-hansen')).toBe('npc_farm');

    const foodBank = invoke('get_reputation', starter(), {
      counterpartyId: 'neighbour:neighbour-foodbank',
    });
    expect(dataOf(foodBank)['counterpartyKind']).toBe('food_bank');
  });
});

describe('NF-04 - standing band gates trade_with_neighbour', () => {
  test('a hostile neighbour refuses the trade without moving state', () => {
    const state = withStanding(starter(), 5);
    const result = invoke('trade_with_neighbour', state, {
      action: 'sell',
      neighbourId: HANSEN,
      product: 'corn',
      quantity: 1,
    });
    expect(result.code).toBe('NEIGHBOUR_HOSTILE');
    expect(result.state).toBe(state);
  });

  test('a strained neighbour trades but is capped on buy quantity', () => {
    const state = withStanding(starter(), 20);
    const tooBig = invoke('trade_with_neighbour', state, {
      action: 'buy',
      neighbourId: HANSEN,
      product: 'seed-corn',
      quantity: 10_000,
    });
    expect(tooBig.code).toBe('NEIGHBOUR_TERMS_RESTRICTED');
    expect(tooBig.state).toBe(state);
  });

  test('a neutral neighbour trade is unchanged', () => {
    const result = invoke('trade_with_neighbour', starter(), {
      action: 'buy',
      neighbourId: HANSEN,
      product: 'seed-corn',
      quantity: 1,
    });
    expect(result.code).toBe('OK');
  });
});

describe('NF-11 - get_community exposes neighbour identity', () => {
  test('the Hansen row carries acres, cropId and lastInteractionDay', () => {
    const traded = invoke('trade_with_neighbour', starter(), {
      action: 'buy',
      neighbourId: HANSEN,
      product: 'seed-corn',
      quantity: 1,
    });
    expect(traded.code).toBe('OK');
    const community = invoke('get_community', traded.state, {});
    const row = (
      dataOf(community)['neighbours'] as Record<string, unknown>[]
    ).find((entry) => entry['id'] === HANSEN);
    expect(row).toMatchObject({
      acres: 160,
      cropId: 'corn',
      lastInteractionDay: 1,
    });
  });
});

describe('NF-12 - provider schema matches the handler surface', () => {
  test('trade_with_neighbour no longer advertises the unread lotId', () => {
    expect(TOOL_ARG_KEYS_BY_NAME['trade_with_neighbour']).not.toContain('lotId');
    expect(TOOL_ARG_KEYS_BY_NAME['trade_with_neighbour']).toEqual(
      expect.arrayContaining(['action', 'neighbourId', 'product', 'quantity']),
    );
  });
});

describe('NF-14 - any adjoining farm is drift-exposed', () => {
  test('a corn neighbour is exposed to a soybean pass', () => {
    const neighbour = hansen(starter());
    expect(neighbourIsDriftExposed(neighbour, 'soybean')).toBe(true);
  });
});

describe('NF-02 / NF-10 - equipment loans move capacity and have consequences', () => {
  test('lend removes a machine from capacity until return', () => {
    const state = starter();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('no machine');
    const before = capacityResourcesForState(state).machines;
    const lent = invoke('share_equipment', state, {
      neighbourId: HANSEN,
      machineId: machine.machineId,
      direction: 'lend',
    });
    expect(lent.code).toBe('OK');
    const after = capacityResourcesForState(lent.state).machines;
    expect(after).toBe(before - 1);
    const loanId = String(dataOf(lent)['loanId']);
    const returned = invoke('return_equipment', lent.state, { loanId });
    expect(returned.code).toBe('OK');
    expect(
      capacityResourcesForState(returned.state).machines,
    ).toBe(before);
  });

  test('borrow adds a neighbour machine and return removes it', () => {
    const state = starter();
    const lender = neighbourLenderMachines(hansen(state))[0];
    if (lender === undefined) throw new Error('no lender machine');
    const before = capacityResourcesForState(state).machines;
    const borrowed = invoke('share_equipment', state, {
      neighbourId: HANSEN,
      neighbourMachineId: lender.machineId,
      direction: 'borrow',
    });
    expect(borrowed.code).toBe('OK');
    expect(
      capacityResourcesForState(borrowed.state).machines,
    ).toBe(before + 1);
    expect(
      borrowed.state.machinery.machines.some(
        (machine) => machine.machineId === lender.machineId,
      ),
    ).toBe(true);
    const loanId = String(dataOf(borrowed)['loanId']);
    const returned = invoke('return_equipment', borrowed.state, { loanId });
    expect(returned.code).toBe('OK');
    expect(
      returned.state.machinery.machines.some(
        (machine) => machine.machineId === lender.machineId,
      ),
    ).toBe(false);
    assertStateInvariants(returned.state);
  });

  test('an unknown neighbour machine is refused', () => {
    const refused = invoke('share_equipment', starter(), {
      neighbourId: HANSEN,
      neighbourMachineId: 'not-a-neighbour-machine',
      direction: 'borrow',
    });
    expect(refused.code).toBe('UNKNOWN_NEIGHBOUR_MACHINE');
  });

  test('an overdue loan is docked and alerted once by the Night sweep', () => {
    const state = starter();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('no machine');
    const lent = invoke('share_equipment', state, {
      neighbourId: HANSEN,
      machineId: machine.machineId,
      direction: 'lend',
    });
    expect(lent.code).toBe('OK');
    const clock = {
      ...lent.state.clock,
      day: lent.state.clock.day + 40,
    };
    const beforeStanding = hansen(lent.state).standing;
    const swept = applyOverdueEquipmentLoanEvents(lent.state, clock);
    expect(hansen(swept).standing).toBe(
      beforeStanding - OVERDUE_EQUIPMENT_LOAN_STANDING_DELTA,
    );
    expect(
      swept.notices.some(
        (notice) => notice.code === 'EQUIPMENT_LOAN_OVERDUE',
      ),
    ).toBe(true);
    const again = applyOverdueEquipmentLoanEvents(swept, clock);
    expect(hansen(again).standing).toBe(hansen(swept).standing);
  });
});

describe('NF-01 - notify_neighbour records a pre-spray window', () => {
  test('a recorded notice is read back by the drift-risk readout', () => {
    const notified = invoke('notify_neighbour', starter(), {
      neighbourId: HANSEN,
    });
    expect(notified.code).toBe('OK');
    expect(
      neighbourNotificationActive(notified.state, HANSEN, notified.state.clock),
    ).toBe(true);
    expect(
      communityReport(notified.state).neighbourNotifications.length,
    ).toBe(1);
    const risk = invoke('get_drift_risk', notified.state, {});
    expect(dataOf(risk)['notifiedNeighbours']).toContain(HANSEN);

    const unknown = invoke('notify_neighbour', starter(), {
      neighbourId: 'nobody',
    });
    expect(unknown.code).toBe('UNKNOWN_NEIGHBOUR');
  });
});

describe('NF-05 - farm neighbour gift outlet', () => {
  test('a bounded product gift moves standing and refuses a replay', () => {
    const state = withCornLot(starter(), 100);
    const before = hansen(state).standing;
    const donated = invoke('donate', state, {
      neighbourId: HANSEN,
      product: 'corn',
      quantity: 100,
      actingAs: 'W-owner',
    });
    expect(donated.code).toBe('OK');
    expect(hansen(donated.state).standing).toBeGreaterThan(before);
    // Same day, same source lot, re-stocked: the engine-derived transfer id
    // still refuses the replay.
    const restocked: FarmState = {
      ...donated.state,
      inventory: state.inventory,
    };
    const replay = invoke('donate', restocked, {
      neighbourId: HANSEN,
      product: 'corn',
      quantity: 100,
      actingAs: 'W-owner',
    });
    expect(replay.code).toBe('DUPLICATE_DONATION');
  });

  test('a water body stays ineligible', () => {
    const result = invoke('donate', starter(), {
      neighbourId: 'neighbour-creek',
      amountCents: 10_000,
      actingAs: 'W-owner',
    });
    expect(result.code).toBe('INVALID_COUNTERPARTY');
  });
});

describe('NF-07 - neighbour buy is capped and posts the right account', () => {
  test('a buy over the acreage-derived ceiling is refused', () => {
    const result = invoke('trade_with_neighbour', starter(), {
      action: 'buy',
      neighbourId: HANSEN,
      product: 'seed-corn',
      quantity: 10_000,
    });
    expect(result.code).toBe('NEIGHBOUR_SUPPLY_EXCEEDED');
    expect(result.state.neighbours).toEqual(starter().neighbours);
  });

  test('a fertilizer buy debits the fertilizer account', () => {
    const result = invoke('trade_with_neighbour', starter(), {
      action: 'buy',
      neighbourId: HANSEN,
      product: 'fertilizer-n',
      quantity: 1,
    });
    expect(result.code).toBe('OK');
    const account = result.state.ledger.accounts.find(
      (row) => row.accountId === 'fertilizer',
    );
    expect(account?.debitsCents ?? 0).toBeGreaterThan(0);
  });
});

describe('NF-08 - neighbour sale is a bounded local farm-gate outlet', () => {
  test('a sale beyond the daily local cap is refused', () => {
    const bushel = catalog.products.products.find(
      (candidate) => candidate.base_price.unit === 'bu',
    );
    if (bushel === undefined) throw new Error('no bushel product');
    const state = withCornLot(starter(), 5_000);
    const result = invoke('trade_with_neighbour', state, {
      action: 'sell',
      neighbourId: HANSEN,
      product: bushel.id,
      quantity: 5_000,
    });
    expect(result.code).toBe('NEIGHBOUR_LOCAL_SALE_CAP');
    expect(result.state).toBe(state);
  });
});

describe('NF-15 - file_complaint needs evidence and escalates repeats', () => {
  test('an odour complaint with no evidence is refused', () => {
    const state = starter();
    const result = invoke('file_complaint', state, {
      neighbourId: HANSEN,
      kind: 'odour',
    });
    expect(result.code).toBe('EVIDENCE_REQUIRED');
    expect(result.state).toBe(state);
  });

  test('a cited complaint succeeds even with evidence', () => {
    const state = starter();
    const fieldId = state.fields[0]?.id ?? '';
    const result = invoke('file_complaint', state, {
      neighbourId: HANSEN,
      kind: 'odour',
      evidence: fieldId,
    });
    expect(result.code).toBe('OK');
    expect(result.state.finance.cashCents).toBe(
      state.finance.cashCents - 100,
    );
  });

  test('a third complaint in a season escalates the standing delta', () => {
    let state = starter();
    const fieldId = state.fields[0]?.id ?? '';
    let firstDelta = 0;
    for (let index = 0; index < 3; index += 1) {
      state = {
        ...state,
        clock: { ...state.clock, day: state.clock.day + 1 },
      };
      const result = invoke('file_complaint', state, {
        neighbourId: HANSEN,
        kind: 'odour',
        evidence: fieldId,
      });
      expect(result.code).toBe('OK');
      state = result.state;
      if (index === 0) firstDelta = Number(dataOf(result)['standingDelta']);
      if (index === 2) {
        expect(dataOf(result)['escalationBand']).toBe('escalated');
        expect(Number(dataOf(result)['standingDelta'])).toBeLessThan(
          firstDelta,
        );
      }
    }
  });
});

describe('NF-09 - elevator competition is a live calendar projection', () => {
  test('the 7-day shared queue moves with the calendar and has a quiet day', () => {
    const arena = createCompetitorArenaState(catalog.competitors!, SEED);
    const booked = (arena.elevatorSlots ?? []).map((slot) => slot.bookedUnits);
    expect(new Set(booked).size).toBeGreaterThan(1);
    expect(booked).toContain(0);
  });
});

describe('NF-13 - display names are unambiguous and capacity basis labelled', () => {
  test('neighbour and rival Hansen rows carry distinct names', async () => {
    const withArena: FarmState = {
      ...starter(),
      competitors: createCompetitorArenaState(catalog.competitors!, SEED),
    };
    const competitors = invoke('get_competitors', withArena, {});
    const rows = dataOf(competitors)['competitors'] as Record<
      string,
      unknown
    >[];
    const rival = rows.find((row) => row['id'] === 'npc-hansen');
    expect(rival?.['name']).toBe('Hansen Family Farm (rival)');
    expect(String(rival?.['capacityBasis']).length).toBeGreaterThan(0);
    const community = invoke('get_community', starter(), {});
    const neighbour = (
      dataOf(community)['neighbours'] as Record<string, unknown>[]
    ).find((row) => row['id'] === HANSEN);
    expect(neighbour?.['name']).toBe('Hansen Family Farm (neighbour)');
  });
});
