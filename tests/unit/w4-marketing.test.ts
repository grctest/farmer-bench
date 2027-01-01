/** Wave 4 regressions for marketing, community and contractor remediation. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import {
  applyCommunityComplaintEvents,
  communityObservationBlock,
  complaintChain,
  createNeighbourState,
} from '../../src/farmbench/engine/community.ts';
import {
  CONTRACTOR_BOOKING_CANCELLATION_PCT,
  CONTRACTOR_BOOKING_KIND,
  contractorBookingCancellationCents,
  contractorBookingWorkOrder,
  coopOpportunityRelevance,
  diversifiedObservationBlock,
  settleDueContractorBookings,
} from '../../src/farmbench/engine/coop-system.ts';
import { ecosystemPendingClawbackCents } from '../../src/farmbench/engine/ecosystem-markets.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { supplyShockReadContext } from '../../src/farmbench/engine/market-rhythm.ts';
import { contractFeeBandMenu } from '../../src/farmbench/engine/marketing-contracts.ts';
import { isExcusedContractStatus } from '../../src/farmbench/engine/marketing-plan.ts';
import { createMarketState } from '../../src/farmbench/engine/markets.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { advancedSystemsToolEntries } from '../../src/farmbench/tools/registry/advanced-systems.ts';

// @lat: [[unit#Unit test suite#w4-marketing]]
const seed = 'w4-marketing';

/** Finds one tool by name or fails loudly. */
function tool(name: string) {
  const entry = advancedSystemsToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`${name} tool not registered`);
  return entry.tool;
}

function openContract(id: string) {
  return {
    id,
    cropId: 'corn',
    buyer: 'buyer-a',
    quantity: 100,
    unit: 'bu',
    priceCentsPerUnit: 500,
    deliveryYearIndex: 0,
    deliveryDay: 200,
    status: 'open' as const,
    deliveredQuantity: 0,
    shortfallQuantity: 0,
    settlementCents: null,
  };
}

describe('wave 4 force-majeure and cancellation accounting', () => {
  test('a granted claim writes relieved without a fictional delivery', async () => {
    const run = await createRun({ seed });
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: 100, phase: 'morning' },
      forceMajeure: { filed: true, zeroTicks: 6, windowTicks: 3 },
      market: {
        ...(run.state.market ?? createMarketState()),
        contracts: [openContract('C-FM')],
      },
    };
    const result = tool('claim_force_majeure').invoke(state, {
      contractId: 'C-FM',
      filed: false,
    });
    expect(result.code).toBe('OK');
    const contract = (result.state.market?.contracts ?? []).find(
      (candidate) => candidate.id === 'C-FM',
    );
    expect(String(contract?.status)).toBe('relieved');
    expect(contract?.deliveredQuantity).toBe(0);
    expect(contract?.grossDeliveredQuantity).toBe(0);
    expect(contract?.shortfallQuantity).toBe(0);
    expect(contract?.settlementCents).toBe(0);
    expect(isExcusedContractStatus(contract?.status ?? '')).toBe(true);
    expect(
      result.state.notices.some(
        (notice) => notice.code === 'FORCE_MAJEURE_RELIEF',
      ),
    ).toBe(true);
  });

  test('cancelling writes cancelled instead of an unmarker default', async () => {
    const run = await createRun({ seed });
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: 100, phase: 'morning' },
      market: {
        ...(run.state.market ?? createMarketState()),
        contracts: [{ ...openContract('C-CANCEL'), priceCentsPerUnit: 1_000 }],
      },
    };
    const result = tool('cancel_forward_contract').invoke(state, {
      contractId: 'C-CANCEL',
    });
    expect(result.code).toBe('OK');
    // A premium forward cancelled at the current spot can never pay cash: the
    // buyback is floored at the contract price.
    expect(result.state.finance.cashCents).toBeLessThanOrEqual(
      state.finance.cashCents,
    );
    const contract = (result.state.market?.contracts ?? []).find(
      (candidate) => candidate.id === 'C-CANCEL',
    );
    expect(String(contract?.status)).toBe('cancelled');
    expect(contract?.deliveredQuantity).toBe(0);
    expect(contract?.shortfallQuantity).toBe(0);
    expect(isExcusedContractStatus(contract?.status ?? '')).toBe(true);
    expect(
      result.state.notices.some(
        (notice) => notice.code === 'CONTRACT_CANCELLED',
      ),
    ).toBe(true);
  });
});

describe('wave 4 supply shock read', () => {
  test('supply shocks are published as input-cost context only', async () => {
    const run = await createRun({ seed });
    const result = tool('get_supply_shocks').invoke(run.state, {});
    expect(result.code).toBe('OK');
    const data = result.data as { context: string; salePriceEffect: string };
    expect(data.context).toBe('input-cost');
    expect(data.salePriceEffect).toBe('none');

    const context = supplyShockReadContext([], {
      yearIndex: run.state.clock.yearIndex,
      day: run.state.clock.day,
    });
    expect(context.severity).toBe(0);
    expect(context.active.length).toBe(0);
  });
});

describe('wave 4 wildlife and security complaint chains', () => {
  function baseState(run: FarmState): FarmState {
    const field = run.fields[0];
    if (field === undefined) throw new Error('run has no field');
    return {
      ...run,
      fields: ['f-w4-a', 'f-w4-b'].map((id) => ({
        ...field,
        id,
        wildlife: {
          controls: [],
          observations: [
            {
              id: `OBS-${id}`,
              yearIndex: run.clock.yearIndex,
              day: run.clock.day,
              values: { deer: 0.82 },
            },
          ],
        },
      })),
      neighbours: [
        createNeighbourState({
          id: 'n-w4',
          name: 'Sensitive neighbour',
          kind: 'farm',
          sensitiveCrop: true,
          distanceKm: 0.4,
        }),
      ],
      events: [],
    };
  }

  test('night auto-files one capped crop-damage complaint', async () => {
    const run = await createRun({ seed });
    const night = {
      ...run.state.clock,
      phase: 'night' as const,
    };
    const next = applyCommunityComplaintEvents(
      baseState(run.state) as Parameters<
        typeof applyCommunityComplaintEvents
      >[0],
      night,
    );
    const complaintNotices = next.notices?.filter(
      (notice) => notice.code === 'CROP_DAMAGE_COMPLAINT',
    );
    expect(complaintNotices?.length).toBe(1);
    expect(next.neighbours?.[0]?.complaints).toBe(1);
    expect(next.neighbours?.[0]?.standing).toBeLessThan(50);

    const chain = complaintChain(next);
    expect(
      chain.some(
        (entry) => entry.source === 'wildlife' && entry.kind === 'crop_damage',
      ),
    ).toBe(true);
    expect(communityObservationBlock(next).complaintChain.length).toBe(
      chain.length,
    );
  });

  test('security alarms move neighbour standing through the same chain', async () => {
    const run = await createRun({ seed });
    const night = { ...run.state.clock, phase: 'night' as const };
    const armed = {
      ...baseState(run.state),
      extendedSystems: {
        ...run.state.extendedSystems,
        security: {
          ...run.state.extendedSystems?.security,
          alarms: [
            {
              id: 'ALARM-W4',
              siteId: 'farmstead',
              investigated: false,
              raisedYearIndex: night.yearIndex,
              raisedDay: night.day,
            },
          ],
        },
      },
    } as Parameters<typeof applyCommunityComplaintEvents>[0];
    const next = applyCommunityComplaintEvents(armed, night);
    expect(
      next.notices?.some(
        (notice) => notice.code === 'SECURITY_ALARM_COMPLAINT',
      ),
    ).toBe(true);
    expect((next.neighbours?.[0]?.complaints ?? 0) >= 1).toBe(true);
    expect(
      complaintChain(next).some((entry) => entry.source === 'security'),
    ).toBe(true);
  });
});

describe('wave 4 contractor booking settlement', () => {
  test('the published cancellation rate is the single 25 percent band', () => {
    expect(CONTRACTOR_BOOKING_CANCELLATION_PCT).toBe(0.25);
    expect(contractorBookingCancellationCents(10_000)).toBe(2_500);
  });

  test('spray and plant bookings build real completed work orders', () => {
    const clock = {
      yearIndex: 0,
      day: 100,
      phase: 'night' as const,
      ticks: 400,
    };
    const item = {
      id: 'CONTRACTOR-spraying-100-1',
      kind: CONTRACTOR_BOOKING_KIND,
      productId: 'spraying',
      supplierId: 'f-w4-a',
      amountCents: 3_000,
      dueDay: 100,
      dueYearIndex: 0,
    };
    const spray = contractorBookingWorkOrder(item, 'f-w4-a', 12, clock, {
      kind: 'spray_field',
      productId: 'herbicide-a',
      rateLPerAcre: 1.5,
    });
    expect(spray.operation).toBe('spray');
    expect(spray.status).toBe('complete');
    expect(spray.effectData).toMatchObject({
      kind: 'spray_field',
      productId: 'herbicide-a',
      rateLPerAcre: 1.5,
    });
    const plant = contractorBookingWorkOrder(
      { ...item, id: 'CONTRACTOR-plant-100-1', productId: 'plant' },
      'f-w4-b',
      12,
      clock,
      {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 10,
        seedUnit: 'seed',
        populationFactor: 1,
      },
    );
    expect(plant.operation).toBe('plant');
    expect(plant.effectData).toMatchObject({
      kind: 'plant_crop',
      cropId: 'corn',
    });
  });

  test('a due booking is charged and cleared at Night', async () => {
    const run = await createRun({ seed });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('run has no field');
    const clock = clockAtTick(
      (run.state.clock.yearIndex * 365 + run.state.clock.day - 1) * 4 + 3,
    );
    const state: FarmState = {
      ...run.state,
      clock,
      scheduled: [
        ...run.state.scheduled,
        {
          id: 'CONTRACTOR-till-100-1',
          kind: CONTRACTOR_BOOKING_KIND,
          dueDay: clock.day,
          dueYearIndex: clock.yearIndex,
          amountCents: 4_000,
          productId: 'till',
          supplierId: field.id,
          quantity: 1,
          unit: 'crew-days',
        },
      ],
    };
    const before = state.finance.cashCents;
    const next = settleDueContractorBookings(state, clock);
    assertStateInvariants(next);
    expect(next.finance.cashCents).toBe(before - 4_000);
    expect(
      next.scheduled.some((item) => item.id === 'CONTRACTOR-till-100-1'),
    ).toBe(false);
    expect(
      next.notices.some(
        (notice) => notice.code === 'CONTRACTOR_BOOKING_SETTLED',
      ),
    ).toBe(true);
  });
});

describe('wave 4 relevance and read menus', () => {
  test('diversified and contract levers keep a nonzero baseline', async () => {
    const run = await createRun({ seed });
    expect(coopOpportunityRelevance(false)).toBe(5);
    expect(coopOpportunityRelevance(true)).toBe(25);
    const block = diversifiedObservationBlock(run.state);
    expect(block.active).toBe(false);
    expect(block.energySites).toBe(0);
    expect(block.digesters).toBe(0);
    expect(block.relevance).toBe(5);
  });

  test('ecosystem reads project pending clawback and fee bands are published', async () => {
    const run = await createRun({ seed });
    const program = run.catalog.ecosystemMarkets?.programs[0];
    expect(program).toBeDefined();
    if (program === undefined) return;
    const record = {
      id: 'ECO-W4',
      programId: program.id,
      contractYears: 1,
      practice: program.practice,
      status: 'verified' as const,
      acres: 10,
      startedYearIndex: 0,
      startedDay: 1,
      endsYearIndex: 1,
      endsDay: 1,
      creditsIssued: 10,
      registryFeeCents: 0,
      permanenceYears: 5,
      settledYearIndex: 0,
      settledDay: 100,
    };
    const pending = ecosystemPendingClawbackCents(record, program, {
      yearIndex: 0,
      day: 100,
    });
    expect(pending).toBeGreaterThan(0);

    const state: FarmState = {
      ...run.state,
      ecosystemMarkets: { records: [record] },
    };
    const result = tool('get_ecosystem_markets').invoke(
      state,
      {},
      {
        catalog: run.catalog,
        seed,
      },
    );
    const data = result.data as {
      records: readonly { pendingClawbackCents: number }[];
      totalPendingClawbackCents: number;
    };
    expect(data.records[0]?.pendingClawbackCents).toBe(pending);
    expect(data.totalPendingClawbackCents).toBe(pending);

    const menu = contractFeeBandMenu();
    expect(menu.length).toBeGreaterThan(0);
    expect(
      menu.every((line) => line.kind.length > 0 && line.centsPerBu >= 0),
    ).toBe(true);
    const negotiation = tool('get_negotiation_status').invoke(run.state, {});
    expect(
      (negotiation.data as { contractFeeBands: readonly unknown[] })
        .contractFeeBands.length,
    ).toBe(menu.length);
  });
});
