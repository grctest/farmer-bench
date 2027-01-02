/** Elevator-buyer entity-readiness regressions (EB-01..EB-12). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { getBuyerStanding } from '../../../src/farmbench/engine/buyer-standing.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import {
  advanceCompetitorArenaState,
  createCompetitorArenaState,
} from '../../../src/farmbench/engine/competitor-arena.ts';
import {
  buyerDispositionForMoisture,
  ELEVATOR_HANDLING_CENTS_PER_BU,
  elevatorMoistureDisposition,
  elevatorSettlementTicketId,
} from '../../../src/farmbench/engine/elevator.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  counterpartyKind,
  negotiationRelationshipFactor,
  seededReservationPriceCents,
} from '../../../src/farmbench/engine/negotiation.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildSalesObservationSlices } from '../../../src/farmbench/engine/observe-views.ts';
import { visibleValidatedProfitOpportunities } from '../../../src/farmbench/engine/profit-opportunities.ts';
import { COUNTERPARTY } from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { negotiationToolEntries } from '../../../src/farmbench/tools/registry/advanced-systems.ts';
import { communityElevatorSlotEntry } from '../../../src/farmbench/tools/registry/community.ts';
import {
  deliverySlotsForDest,
  phaseDeliverySlot,
  ELEVATOR_HANDLING_CENTS_PER_BU as TOOL_HANDLING_CENTS_PER_BU,
} from '../../../src/farmbench/tools/registry/logistics.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const context = { catalog, seed: 'workers-elevator-buyer' };
if (catalog.competitors === undefined || catalog.negotiation === undefined) {
  throw new TypeError('test catalog is missing competitors or negotiation');
}
const competitors = catalog.competitors;
const negotiationProfiles = catalog.negotiation.profiles;

/** Invokes a registered tool the way the dispatcher does. */
function invoke(name: string, state: FarmState, args: unknown) {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`missing tool ${name}`);
  return definition.invoke(state, args, context as never);
}

/** Tool result payload as a record. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** Farm with one saleable lot at the given storage location. */
function withLot(
  overrides: Partial<FarmState['inventory'][number]> = {},
): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    inventory: [
      ...base.inventory,
      {
        id: 'L-EB-TEST',
        productId: 'corn',
        quantity: 100,
        unit: 'bu',
        valueCents: 50_000,
        grade: 'US No. 1',
        storageStructureId: 'elevator',
        ...overrides,
      },
    ],
  };
}

/** Farm whose only inventory lot is the elevator test lot. */
function withOnlyLot(
  overrides: Partial<FarmState['inventory'][number]> = {},
): FarmState {
  const state = withLot(overrides);
  return {
    ...state,
    inventory: state.inventory.filter((lot) => lot.id === 'L-EB-TEST'),
  };
}

/** Attaches the competitor arena that standard opening state leaves opt-in. */
function withCompetitors(state: FarmState): FarmState {
  return {
    ...state,
    competitors:
      state.competitors ??
      createCompetitorArenaState(competitors, context.seed),
  };
}

/** Farm with a lot but no delivery infrastructure (direct spot sales only). */
function withDirectLot(
  overrides: Partial<FarmState['inventory'][number]> = {},
): FarmState {
  const { elevator: _elevator, ...base } = buildStartingState(catalog);
  return {
    ...base,
    configId: 'legacy-direct',
    inventory: [
      ...base.inventory,
      {
        id: 'L-EB-DIRECT',
        productId: 'corn',
        quantity: 100,
        unit: 'bu',
        valueCents: 50_000,
        grade: 'US No. 1',
        ...overrides,
      },
    ],
  };
}

/** Cash delta in the ledger between two states. */
function cashDelta(before: FarmState, after: FarmState): number {
  return (
    accountBalanceCents(after.ledger, 'cash') -
    accountBalanceCents(before.ledger, 'cash')
  );
}

// @lat: [[marketing-channels#Marketing channels#Elevator and freight]]
describe('EB-01 severe-moisture gate is shared by both sale outlets', () => {
  test('a 24% corn lot is rejected by sell_spot and settle_elevator', () => {
    const wet = { moisturePct: 24 };
    const spot = invoke('sell_spot', withDirectLot(wet), {
      crop: 'corn',
      lotId: 'L-EB-DIRECT',
      quantity: 100,
    });
    expect(spot.code).toBe('ELEVATOR_REJECTED');
    expect(dataOf(spot)).toMatchObject({
      enablingTool: 'manage_storage',
      action: 'dry_batch',
      targetMoisturePct: 15,
    });

    const elevatorState = withLot(wet);
    const settled = invoke('settle_elevator', elevatorState, {
      lotId: 'L-EB-TEST',
    });
    expect(settled.code).toBe('ELEVATOR_REJECTED');
    expect(dataOf(settled)).toMatchObject({
      enablingTool: 'manage_storage',
      action: 'dry_batch',
      targetMoisturePct: 15,
    });
    expect(cashDelta(elevatorState, settled.state)).toBe(0);
  });

  test('a clean lot settles once at each outlet with a single cash posting', () => {
    const direct = withDirectLot({ moisturePct: 13 });
    const spot = invoke('sell_spot', direct, {
      crop: 'corn',
      lotId: 'L-EB-DIRECT',
      quantity: 50,
    });
    expect(spot.code).toBe('OK');
    expect(cashDelta(direct, spot.state)).toBeGreaterThan(0);

    const elevatorState = withLot({ moisturePct: 13 });
    const settled = invoke('settle_elevator', elevatorState, {
      lotId: 'L-EB-TEST',
    });
    expect(settled.code).toBe('OK');
    const delta = cashDelta(elevatorState, settled.state);
    expect(delta).toBeGreaterThan(0);
    expect(delta).toBe(
      (dataOf(settled)['settlementTicket'] as { netCents: number }).netCents,
    );
  });
});

describe('EB-02 settlement ticket is authoritative, replay-guarded and reconciled', () => {
  test('cash equals the ticket net and the ticket id is persisted once', () => {
    const state = withLot();
    const result = invoke('settle_elevator', state, { lotId: 'L-EB-TEST' });
    expect(result.code).toBe('OK');
    const ticket = dataOf(result)['settlementTicket'] as { netCents: number };
    expect(cashDelta(state, result.state)).toBe(ticket.netCents);
    expect(dataOf(result)['ticketId']).toBe(
      elevatorSettlementTicketId({
        lotId: 'L-EB-TEST',
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        workOrderId: 'L-EB-TEST',
      }),
    );
    expect(result.state.elevator?.settlements).toHaveLength(1);
    assertStateInvariants(result.state);

    const replay = invoke('settle_elevator', result.state, {
      ticketId: 'L-EB-TEST',
    });
    expect(replay.code).toBe('ALREADY_SETTLED');
    expect(cashDelta(result.state, replay.state)).toBe(0);
  });

  test('a fabricated ticket id is not a valid lot and posts no cash', () => {
    const state = withLot();
    const result = invoke('settle_elevator', state, {
      ticketId: 'FABRICATED-TICKET',
    });
    expect(result.code).toBe('UNKNOWN_LOT');
    expect(cashDelta(state, result.state)).toBe(0);
  });
});

describe('EB-03 buyer negotiations address a named buyer-staff counterparty', () => {
  test('the named id is seeded and readable with a bounded score', () => {
    const state = buildStartingState(catalog);
    const read = invoke('get_reputation', state, {
      counterpartyId: COUNTERPARTY.elevatorStaff,
    });
    expect(read.code).toBe('OK');
    const score = dataOf(read)['score'] as number;
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
    expect(getBuyerStanding(state, COUNTERPARTY.elevatorStaff).score).toBe(
      getBuyerStanding(state, COUNTERPARTY.elevator).score,
    );
  });

  test('a buyer profile normalises the identity and echoes the caller override', () => {
    const opened = invoke('open_negotiation', buildStartingState(catalog), {
      counterpartyKind: 'buyer',
      counterpartyId: 'buyer',
      subjectKind: 'output',
      subjectId: 'corn',
    });
    expect(opened.code).toBe('OK');
    const session = opened.state.negotiation?.sessions?.[0];
    expect(session?.counterpartyId).toBe(COUNTERPARTY.elevatorStaff);
    expect(session?.relationshipScore).toBe(
      getBuyerStanding(opened.state, COUNTERPARTY.elevatorStaff).score,
    );
    expect(dataOf(opened)['ignoredArgs']).toContain('counterpartyId');
  });
});

describe('EB-04 catalog delivery slots gate bookings and settlement', () => {
  test('an evening booking is rejected and a morning booking succeeds', () => {
    const state = withLot();
    const eveningState: FarmState = {
      ...state,
      clock: clockAtTick(state.clock.ticks - (state.clock.ticks % 4) + 2),
    };
    const evening = invoke('schedule_delivery', eveningState, {
      dest: 'elevator',
      deliveryDay: 3,
      bushels: 100,
    });
    expect(evening.code).toBe('OUT_OF_HOURS');
    expect(dataOf(evening)['enablingTool']).toBe('schedule_delivery');
    expect(evening.state.scheduled).toHaveLength(state.scheduled.length);

    const morning = invoke('schedule_delivery', state, {
      dest: 'elevator',
      deliveryDay: 3,
      bushels: 100,
    });
    expect(morning.code).toBe('OK');
    expect(morning.state.scheduled.length).toBe(state.scheduled.length + 1);
  });

  test('enforceDelivery:false cannot bypass the receiving-hours gate', () => {
    const state = withLot();
    const evening: FarmState = {
      ...state,
      clock: clockAtTick(state.clock.ticks - (state.clock.ticks % 4) + 2),
    };
    const result = invoke('schedule_delivery', evening, {
      dest: 'elevator',
      deliveryDay: 3,
      bushels: 100,
      enforceDelivery: false,
    });
    expect(result.code).toBe('OUT_OF_HOURS');
    expect(result.state.scheduled).toHaveLength(evening.scheduled.length);
  });

  test('hours and slots are published in the elevator observation slice', () => {
    const elevator = buildSalesObservationSlices(
      withCompetitors(withLot()),
      false,
    )?.elevator;
    expect(elevator?.operatingHoursPerDay).toBeGreaterThan(0);
    expect(elevator?.deliverySlots).toContain('morning');
    expect(elevator?.deliverySlots).toContain('afternoon');
  });
});

describe('EB-05 NPC and farm bookings share one visible slot', () => {
  test('farm reservations are mirrored and survive a daily refresh', () => {
    const state = withCompetitors(withLot());
    const slotsBefore = state.competitors?.elevatorSlots ?? [];
    const slotBefore = slotsBefore.find(
      (candidate) => candidate.id === 'SLOT-0-003',
    );
    const npcBu = slotBefore?.bookedUnits ?? 0;
    expect(npcBu).toBeGreaterThan(0);

    const booked = invoke('schedule_delivery', state, {
      dest: 'elevator',
      deliveryDay: 3,
      bushels: 100,
    });
    expect(booked.code).toBe('OK');
    const slot = booked.state.competitors?.elevatorSlots?.find(
      (candidate) => candidate.id === 'SLOT-0-003',
    );
    expect(slot?.farmBookedUnits).toBe(100);
    const available =
      slot === undefined
        ? 0
        : slot.capacityUnits - slot.bookedUnits - (slot.farmBookedUnits ?? 0);
    expect(available).toBe(5000 - 100 - npcBu);

    const rolled: FarmState = {
      ...booked.state,
      clock: clockAtTick(
        (booked.state.clock.yearIndex * 365 + 2 - 1) * 4 +
          PHASES.indexOf(booked.state.clock.phase),
      ),
    };
    const advanced = advanceCompetitorArenaState(rolled, competitors);
    const preserved = advanced.competitors?.elevatorSlots?.find(
      (candidate) => candidate.id === 'SLOT-0-003',
    );
    expect(preserved?.farmBookedUnits).toBe(100);
    assertStateInvariants(advanced);
  });
});

describe('EB-06 observation matches settlement standing and quality facts', () => {
  test('blended standing, dockage fields and the elevator lever are visible', () => {
    const base = withOnlyLot({
      moisturePct: 18,
      harvestReport: { crackedGrainPct: 0.2 } as never,
    });
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        marketSalePaths: {
          contracts: base.extendedSystems?.marketSalePaths?.contracts ?? 0,
          counterpartyStanding: { elevator: 30 },
        },
      },
    };
    const sales = buildSalesObservationSlices(state, false);
    const lot = sales?.saleableLots?.find(
      (candidate) => candidate.lotId === 'L-EB-TEST',
    );
    expect(sales?.buyerTerms?.priceMultiplier).toBe(
      getBuyerStanding(state, COUNTERPARTY.elevator).priceMultiplier,
    );
    expect(lot?.buyerStandingMultiplier).toBe(
      getBuyerStanding(state, COUNTERPARTY.elevator).priceMultiplier,
    );
    expect(lot?.crackedGrainPct).toBe(0.2);
    expect(lot?.dockagePct).toBeGreaterThan(0);
    expect(lot?.inspectionRecommended).toBe(true);
    expect(
      visibleValidatedProfitOpportunities(state).some(
        (opportunity) =>
          opportunity.tool === 'settle_elevator' &&
          (opportunity.enablingTool ?? '') === 'haul_load',
      ),
    ).toBe(true);
  });

  test('a clean dry lot reports no dockage recommendation', () => {
    const sales = buildSalesObservationSlices(
      withOnlyLot({
        moisturePct: 13,
        harvestReport: { crackedGrainPct: 0 } as never,
      }),
      false,
    );
    const lot = sales?.saleableLots?.find(
      (candidate) => candidate.lotId === 'L-EB-TEST',
    );
    expect(lot?.dockagePct).toBe(0);
    expect(lot?.inspectionRecommended).toBe(false);
  });
});

describe('EB-07 NOT_AT_ELEVATOR discloses the hidden activation step', () => {
  test('an unhauled lot carries enabling tools and posts no cash', () => {
    const state: FarmState = {
      ...withLot(),
      inventory: [
        ...buildStartingState(catalog).inventory,
        {
          id: 'L-EB-UNHAULED',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 50_000,
          grade: 'US No. 1',
        },
      ],
    };
    const result = invoke('settle_elevator', state, {
      lotId: 'L-EB-UNHAULED',
    });
    expect(result.code).toBe('NOT_AT_ELEVATOR');
    expect(dataOf(result)).toMatchObject({
      enablingTool: 'haul_load',
      nextTool: 'activate_work_order',
    });
    expect(cashDelta(state, result.state)).toBe(0);
  });

  test('a proposed haul order is surfaced as an actionable alert', () => {
    const state = withLot();
    const withOrder: FarmState = {
      ...state,
      workOrders: [
        {
          id: 'WO-EB-HAUL',
          operation: 'haul',
          fieldId: state.fields[0]?.id ?? '',
          acres: 1,
          machineId: '',
          operatorId: '',
          priority: 0,
          createdTick: state.clock.ticks,
          dueDay: null,
          status: 'proposed',
          progressPct: 0,
          totalDistanceKm: 0,
          remainingDistanceKm: 0,
          areaRateAcH: 1,
          startedTick: state.clock.ticks,
          lastProgressTick: state.clock.ticks,
          pausedReason: null,
          pausedDay: null,
          pausedYearIndex: null,
          effectData: {
            kind: 'haul_grain',
            lotId: 'L-EB-TEST',
            bushels: 100,
            dest: 'elevator',
          },
        },
      ],
    };
    expect(
      buildObservation(withOrder).alerts.some(
        (alert) =>
          alert.id === 'haul:pending:WO-EB-HAUL' &&
          alert.enablingTool === 'activate_work_order',
      ),
    ).toBe(true);
  });
});

describe('EB-08 buyer relationship weight comes from the catalog', () => {
  const base = {
    seed: 'eb-08',
    sessionId: 'NEG-EB-08',
    subjectKind: 'output' as const,
    fairPriceCents: 500,
    openedDay: 1,
    relationshipScore: 80,
  };
  const buyer = negotiationProfiles.find(
    (profile) => profile.id === 'neg-buyer-standard',
  );
  const supplier = negotiationProfiles.find(
    (profile) => profile.id === 'neg-supplier-standard',
  );
  if (buyer === undefined || supplier === undefined) {
    throw new TypeError('missing negotiation catalog profiles');
  }

  test('different published weights produce different reservation prices', () => {
    expect(buyer.relationship_weight_pct).not.toBe(
      supplier.relationship_weight_pct,
    );
    expect(negotiationRelationshipFactor(buyer, 80)).not.toBe(
      negotiationRelationshipFactor(supplier, 80),
    );
    expect(seededReservationPriceCents({ ...base, profile: buyer })).not.toBe(
      seededReservationPriceCents({ ...base, profile: supplier }),
    );
  });

  test('a zero weight keeps the neutral factor and never produces NaN', () => {
    const flat = { ...buyer, relationship_weight_pct: 0 };
    expect(negotiationRelationshipFactor(flat, 80)).toBe(1);
    expect(
      Number.isFinite(seededReservationPriceCents({ ...base, profile: flat })),
    ).toBe(true);
  });
});

describe('EB-09 the handling fee has one engine-owned source', () => {
  test('the published tool constant is the engine constant', () => {
    expect(TOOL_HANDLING_CENTS_PER_BU).toBe(ELEVATOR_HANDLING_CENTS_PER_BU);
  });
});

describe('EB-10 provider schemas expose the aliases the handlers read', () => {
  test('settle_elevator and schedule_delivery aliases are expressible', () => {
    const settleKeys = fallbackArgKeysFor('settle_elevator');
    for (const key of [
      'ticketId',
      'dest',
      'destination',
      'basisCentsPerBu',
      'premiumCentsPerBu',
    ]) {
      expect(settleKeys).toContain(key);
    }
    expect(fallbackArgKeysFor('schedule_delivery')).toContain('destination');
  });

  test('dispatch validation and the provider schema accept the same alias', () => {
    const tool = findTool('settle_elevator');
    if (tool === undefined) throw new TypeError('missing settle_elevator');
    const validationProperties = tool.validationInputSchema?.['properties'] as
      | Record<string, unknown>
      | undefined;
    const exportedProperties = tool.inputSchema?.['properties'] as
      | Record<string, unknown>
      | undefined;
    expect(validationProperties?.['ticketId']).toBeDefined();
    expect(exportedProperties?.['ticketId']).toBeDefined();
  });
});

describe('EB-11 community navigation resolves the single live slot tool', () => {
  test('the alias returns the registered foundation entry', () => {
    expect(communityElevatorSlotEntry()?.tool.name).toBe('get_elevator_slots');
    expect(findTool('get_elevator_slots')?.name).toBe('get_elevator_slots');
  });
});

describe('EB-12 the seven-day slot window wraps the crop-year boundary', () => {
  test('day 363 publishes next-year slots with unique ids', () => {
    const state = withCompetitors({
      ...buildStartingState(catalog),
      clock: clockAtTick(
        (buildStartingState(catalog).clock.yearIndex * 365 + 363 - 1) * 4 +
          PHASES.indexOf(buildStartingState(catalog).clock.phase),
      ),
    });
    const advanced = advanceCompetitorArenaState(state, competitors);
    const slots = advanced.competitors?.elevatorSlots ?? [];
    expect(slots.map((slot) => slot.day)).toEqual([363, 364, 365, 1, 2, 3, 4]);
    expect(new Set(slots.map((slot) => slot.id)).size).toBe(slots.length);
    expect(
      slots
        .filter((slot) => slot.day <= 4)
        .every((slot) => slot.id.startsWith('SLOT-1-')),
    ).toBe(true);
    assertStateInvariants(advanced);
  });

  test('phase to slot mapping is catalog-shaped', () => {
    expect(phaseDeliverySlot('morning')).toBe('morning');
    expect(phaseDeliverySlot('afternoon')).toBe('afternoon');
    expect(phaseDeliverySlot('evening')).toBe('evening');
    expect(deliverySlotsForDest(catalog, 'spot_elevator')).toEqual([
      'morning',
      'afternoon',
    ]);
  });
});

/** Accepted output negotiation session against the EB test lot. */
function acceptedNegotiation(
  overrides: Partial<FarmState['inventory'][number]> = {},
): { state: FarmState; sessionId: string } {
  const base = withLot(overrides);
  const opened = invoke('open_negotiation', base, {
    profileId: 'neg-buyer-standard',
    subjectKind: 'output',
    subjectId: 'L-EB-TEST',
  });
  expect(opened.code).toBe('OK');
  const session = opened.state.negotiation?.sessions?.[0];
  if (session === undefined) throw new TypeError('missing negotiation session');
  const accepted = invoke('make_negotiation_offer', opened.state, {
    sessionId: session.id,
    priceCents: session.reservationPriceCents ?? 0,
    quantity: 100,
    unit: 'bu',
  });
  expect(accepted.code).toBe('ACCEPTED');
  return { state: accepted.state, sessionId: session.id };
}

describe('EB-13 negotiated sales share the elevator quality and lien gates', () => {
  test('a 24% moisture lot is refused by settle_negotiated_sale', () => {
    const accepted = acceptedNegotiation({ moisturePct: 24 });
    const refused = invoke('settle_negotiated_sale', accepted.state, {
      sessionId: accepted.sessionId,
    });
    expect(refused.code).toBe('ELEVATOR_REJECTED');
    expect(dataOf(refused)).toMatchObject({
      lotId: 'L-EB-TEST',
      enablingTool: 'manage_storage',
      action: 'dry_batch',
      targetMoisturePct: 15,
    });
    expect(cashDelta(accepted.state, refused.state)).toBe(0);
  });

  test('a pledged lot is refused with the lien code and no cash moves', () => {
    const accepted = acceptedNegotiation({ moisturePct: 13 });
    const pledged: FarmState = {
      ...accepted.state,
      programsState: {
        applications: [
          ...(accepted.state.programsState?.applications ?? []),
          'collateral_pledge:L-EB-TEST',
        ],
        funds: accepted.state.programsState?.funds ?? {},
      },
    };
    const refused = invoke('settle_negotiated_sale', pledged, {
      sessionId: accepted.sessionId,
    });
    expect(refused.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(cashDelta(pledged, refused.state)).toBe(0);
  });

  test('an accepted clean in-band session settles once and raises standing', () => {
    const accepted = acceptedNegotiation({ moisturePct: 13 });
    const before = getBuyerStanding(
      accepted.state,
      COUNTERPARTY.elevator,
    ).score;
    const settled = invoke('settle_negotiated_sale', accepted.state, {
      sessionId: accepted.sessionId,
    });
    expect(settled.code).toBe('OK');
    expect(cashDelta(accepted.state, settled.state)).toBeGreaterThan(0);
    const after = getBuyerStanding(settled.state, COUNTERPARTY.elevator).score;
    expect(after).toBeGreaterThanOrEqual(before);
    expect(
      settled.state.negotiation?.sessions?.find(
        (session) => session.id === accepted.sessionId,
      )?.note,
    ).toBe('settled');
  });
});

describe('EB-14 the buyer contact is a named catalog person', () => {
  test('get_community publishes a catalog name and role', () => {
    const state = buildStartingState(catalog);
    const result = invoke('get_community', state, {});
    expect(result.code).toBe('OK');
    const staff = dataOf(result)['buyerStaff'] as Record<string, unknown>;
    expect(typeof staff['name']).toBe('string');
    expect(staff['name']).not.toBe('');
    expect(staff['name']).not.toBe('Local elevator spot buyer contact');
    expect(staff['role']).toBeString();
    expect(staff['id']).toBe(COUNTERPARTY.elevatorStaff);
    expect(staff['standingKey']).toBe(COUNTERPARTY.elevator);
    const contact = catalog.markets.contacts?.find(
      (candidate) => candidate.id === COUNTERPARTY.elevatorStaff,
    );
    expect(contact).toBeDefined();
    expect(staff['name']).toBe(contact?.name);
    expect(staff['role']).toBe(contact?.role);
  });

  test('an unknown buyer contact id yields no fabricated name', () => {
    const strippedCatalog = {
      ...catalog,
      markets: { ...catalog.markets, contacts: [] },
    };
    const definition = findTool('get_community');
    if (definition === undefined) throw new TypeError('missing get_community');
    const result = definition.invoke(buildStartingState(catalog), {}, {
      catalog: strippedCatalog,
      seed: 'eb-14',
    } as never);
    expect(result.code).toBe('OK');
    // No catalog contact record means no buyer staff entity to address.
    expect(dataOf(result)['buyerStaff']).toBeNull();
  });
});

describe('EB-15 the matrix preview never deducts a moisture discount it does not charge', () => {
  test('a wet lot previews no moisture discount line and a settlement-consistent net', () => {
    const state = withLot({
      moisturePct: 18,
      grade: 'US No. 1',
      storageStructureId: 'elevator',
    });
    const preview = invoke('get_elevator_matrix', state, {
      lotId: 'L-EB-TEST',
      dest: 'spot_elevator',
    });
    expect(preview.code).toBe('OK');
    const lines = dataOf(preview)['ticketLines'] as
      | readonly { label: string; amountCents: number }[]
      | undefined;
    expect((lines ?? []).some((line) => line.label === 'grade_discount')).toBe(
      false,
    );
    const settlement =
      (dataOf(preview)['settlementCents'] as number | undefined) ?? 0;
    const settled = invoke('settle_elevator', state, {
      lotId: 'L-EB-TEST',
    });
    expect(settled.code).toBe('OK');
    expect(settlement).toBeGreaterThan(0);
    expect(settlement).toBe(
      (dataOf(settled)['settlementTicket'] as { netCents: number }).netCents,
    );
  });
});

describe('EB-16 the buyer profile publishes its concession and spread terms', () => {
  test('get_negotiation_status returns the neg-buyer-standard terms', () => {
    const opened = invoke('open_negotiation', buildStartingState(catalog), {
      profileId: 'neg-buyer-standard',
      subjectKind: 'output',
      subjectId: 'corn',
    });
    expect(opened.code).toBe('OK');
    const session = opened.state.negotiation?.sessions?.[0];
    if (session === undefined) throw new TypeError('missing session');
    const status = invoke('get_negotiation_status', opened.state, {
      sessionId: session.id,
    });
    expect(status.code).toBe('OK');
    const rows = dataOf(status)['sessions'] as readonly Record<
      string,
      unknown
    >[];
    const terms = rows[0]?.['profileTerms'] as
      | Record<string, unknown>
      | undefined;
    expect(terms).toMatchObject({
      maxRounds: 4,
      initialConcessionPct: 1.5,
      perRoundConcessionPct: 54,
      relationshipWeightPct: 20,
      reservationSpreadPct: 10,
      expiryDays: 5,
    });
    // The seeded walk-away price stays hidden.
    expect(rows[0]?.['reservationPriceCents']).toBeUndefined();
  });
});

describe('EB-17 the elevator slot day filter is reachable through dispatch', () => {
  test('the provider schema advertises the day filter the handler reads', () => {
    const tool = findTool('get_elevator_slots');
    if (tool === undefined) throw new TypeError('missing get_elevator_slots');
    const properties = tool.inputSchema?.['properties'] as
      | Record<string, unknown>
      | undefined;
    expect(properties?.['day']).toBeDefined();
    expect(properties?.['dayIndex']).toBeDefined();
  });

  test('day: 363 reports that day and day: 400 is rejected by validation', () => {
    const state = withCompetitors({
      ...buildStartingState(catalog),
      clock: clockAtTick(
        (buildStartingState(catalog).clock.yearIndex * 365 + 360 - 1) * 4 +
          PHASES.indexOf(buildStartingState(catalog).clock.phase),
      ),
    });
    const advanced = advanceCompetitorArenaState(state, competitors);
    const result = invoke('get_elevator_slots', advanced, { day: 363 });
    expect(result.code).toBe('OK');
    const slots = dataOf(result)['slots'] as
      | readonly { day: number }[]
      | undefined;
    expect((slots ?? []).some((slot) => slot.day === 363)).toBe(true);
    const tool = findTool('get_elevator_slots');
    if (tool === undefined) throw new TypeError('missing get_elevator_slots');
    expect(validateToolArgs(tool, { day: 363 }).ok).toBe(true);
    const invalid = validateToolArgs(tool, { day: 400 });
    expect(invalid.ok).toBe(false);
    expect(invalid.issues.length).toBeGreaterThan(0);
  });
});

describe('EB-18 counterpartyKind classifies the spot elevator channel as a buyer', () => {
  test('spot_elevator and the named staff fold into the buyer kind', () => {
    expect(counterpartyKind('spot_elevator')).toBe('buyer');
    expect(counterpartyKind(COUNTERPARTY.elevator)).toBe('buyer');
    expect(counterpartyKind(COUNTERPARTY.elevatorStaff)).toBe('buyer');
    expect(counterpartyKind('npc-other')).toBe('npc_farm');
  });
});

describe('EB-19 the buyer moisture disposition alias classifies identically', () => {
  test('buyerDispositionForMoisture is the live elevatorMoistureDisposition', () => {
    expect(buyerDispositionForMoisture(24, 15.5, 15)).toBe('reject');
    expect(buyerDispositionForMoisture(15, 15.5, 15)).toBe('accept');
    expect(buyerDispositionForMoisture(16, 15.5, 18)).toBe('dry');
    expect(buyerDispositionForMoisture).toBe(elevatorMoistureDisposition);
    expect(buyerDispositionForMoisture(24, 15.5, 15)).toBe(
      elevatorMoistureDisposition(24, 15.5, 15),
    );
  });
});

describe('EB-20 the negotiation entry projection contains the live settlement tools', () => {
  test('every projected name resolves through the registry', () => {
    const names = negotiationToolEntries.map(({ tool }) => tool.name);
    expect(names).toContain('open_negotiation');
    expect(names).toContain('make_negotiation_offer');
    expect(names).toContain('settle_negotiated_sale');
    for (const name of names) {
      expect(findTool(name)?.name).toBe(name);
    }
  });
});

describe('EB-21 the settlement receipt discloses where the handling fee posts', () => {
  test('settle_elevator reports the haul-completion split', () => {
    const state = withLot({ moisturePct: 13 });
    const settled = invoke('settle_elevator', state, {
      lotId: 'L-EB-TEST',
    });
    expect(settled.code).toBe('OK');
    expect(dataOf(settled)['handlingCentsPerBu']).toBe(
      ELEVATOR_HANDLING_CENTS_PER_BU,
    );
    expect(dataOf(settled)['handlingFeePostedBy']).toBe('haul_completion');
    expect(typeof dataOf(settled)['handlingFeeNote']).toBe('string');
    const ticket = dataOf(settled)['settlementTicket'] as {
      lines: readonly { label: string }[];
    };
    // The receipt still prints no handling line; the haul posted it once.
    expect(ticket.lines.some((line) => line.label === 'handling_fee')).toBe(
      false,
    );
  });
});
