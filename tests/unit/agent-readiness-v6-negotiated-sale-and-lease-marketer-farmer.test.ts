/** Agent-readiness v6 regressions for the negotiated-sale-and-lease marketer (NEG-01..NEG-09). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import type { FinanceNightContext } from '../../src/farmbench/engine/finance/night-context.ts';
import { leaseRentNight } from '../../src/farmbench/engine/finance/obligations-night.ts';
import { LEASE_RENT_PER_ACRE_BAND_CENTS } from '../../src/farmbench/engine/lease-engine.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../src/farmbench/engine/ledger.ts';
import {
  createNegotiationSession,
  negotiationRelationshipFactor,
  openingCounterQuoteCents,
  seededReservationPriceCents,
} from '../../src/farmbench/engine/negotiation.ts';
import { namedDeadlines } from '../../src/farmbench/engine/observe-alerts.ts';
import { adjustReputation } from '../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const SEED = 'v6-neg-marketer';
const PARCEL_ID = 'river_bottom_80';
const catalog = await loadCatalogBundle();

const landlordProfile = (() => {
  const profile = catalog.negotiation?.profiles.find(
    (candidate) => candidate.counterparty_kind === 'landlord',
  );
  if (profile === undefined) throw new Error('missing landlord profile');
  return profile;
})();

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  context: { catalog?: typeof catalog } = { catalog },
) {
  const definition = findTool(name);
  if (definition === undefined) throw new Error(`missing tool ${name}`);
  return definition.invoke(state, args, { seed: SEED, ...context });
}

function dataOf(result: { data?: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function withLot(state: FarmState, lot: Record<string, unknown>): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'LOT-NEG',
        productId: 'corn',
        quantity: 1_000,
        unit: 'bu',
        valueCents: 450_000,
        grade: 'US No. 1',
        ...lot,
      } as never,
    ],
  };
}

function acceptedLeaseState(
  state: FarmState,
  priceCents: number,
  options: { openedDay?: number } = {},
): { state: FarmState; sessionId: string; expiresDay: number } {
  const opened = createNegotiationSession({
    seed: SEED,
    sessionId: 'NEG-LEASE-V6',
    profile: landlordProfile,
    counterpartyId: 'landlord-hansen',
    subjectKind: 'lease',
    subjectId: PARCEL_ID,
    fairPriceCents: priceCents,
    relationshipScore: 50,
    openedYearIndex: state.clock.yearIndex,
    openedDay: options.openedDay ?? state.clock.day,
  });
  const sessionId = opened.id;
  return {
    state: {
      ...state,
      negotiation: {
        sessions: [
          {
            ...opened,
            status: 'accepted' as const,
            offers: [
              {
                round: 1,
                by: 'farmer' as const,
                priceCents,
                yearIndex: state.clock.yearIndex,
                day: options.openedDay ?? state.clock.day,
              },
            ],
          },
        ],
        lastNegotiationYearIndex: state.clock.yearIndex,
        lastNegotiationDay: state.clock.day,
      },
    },
    sessionId,
    expiresDay: opened.expiresDay ?? 0,
  };
}

function nightContext(state: FarmState): FinanceNightContext {
  return {
    clock: state.clock,
    seed: SEED,
    inspectionProbability: 0,
  };
}

describe('NEG-01 lease negotiation opening is reachable', () => {
  test('open_negotiation quotes a catalog parcel at the per-acre rent band', () => {
    const opened = invoke('open_negotiation', base(), {
      profileId: 'neg-landlord-standard',
      counterpartyKind: 'landlord',
      subjectKind: 'lease',
      subjectId: PARCEL_ID,
    });
    expect(opened.code).toBe('OK');
    const session = opened.state.negotiation?.sessions?.[0];
    expect(session?.subjectKind).toBe('lease');
    expect(session?.markCents).toBeGreaterThanOrEqual(
      LEASE_RENT_PER_ACRE_BAND_CENTS.min,
    );
    expect(session?.markCents).toBeLessThanOrEqual(
      LEASE_RENT_PER_ACRE_BAND_CENTS.max,
    );
  });
});

describe('NEG-02 accepted lease session expiry', () => {
  test('settling after the window closes is refused without binding a lease', () => {
    const leaseState = acceptedLeaseState(base(), 26_000);
    const before = leaseState.state.leases?.agreements.length ?? 0;
    const expired: FarmState = {
      ...leaseState.state,
      clock: {
        ...leaseState.state.clock,
        day: leaseState.expiresDay + 1,
      },
    };
    const refused = invoke('settle_negotiated_lease', expired, {
      sessionId: leaseState.sessionId,
    });
    expect(refused.code).toBe('EXPIRED');
    expect(dataOf(refused)['enablingTool']).toBe('reopen_negotiation');
    expect(refused.state.leases?.agreements.length ?? 0).toBe(before);
    expect(refused.state.negotiation?.sessions?.[0]?.status).toBe('expired');
  });
});

describe('NEG-03 negotiated lease rent unit', () => {
  test('a multi-acre lease binds exactly the agreed per-acre rate times acres', () => {
    const opened = invoke('open_negotiation', base(), {
      profileId: 'neg-landlord-standard',
      counterpartyKind: 'landlord',
      subjectKind: 'lease',
      subjectId: PARCEL_ID,
    });
    expect(opened.code).toBe('OK');
    const session = opened.state.negotiation?.sessions?.[0];
    if (session === undefined) throw new Error('missing session');
    const perAcre = session.markCents ?? 0;
    const accepted = invoke('make_negotiation_offer', opened.state, {
      sessionId: session.id,
      priceCents: perAcre,
    });
    expect(accepted.code).toBe('ACCEPTED');
    const settled = invoke('settle_negotiated_lease', accepted.state, {
      sessionId: session.id,
    });
    expect(settled.code).toBe('OK');
    const data = dataOf(settled);
    expect(data['acres']).toBe(80);
    expect(data['annualRentCents']).toBe(80 * perAcre);
    expect(data['agreedPriceCents']).toBe(80 * perAcre);
    expect(data['agreedPriceCentsPerAcre']).toBe(perAcre);
    // The old defect clamped the annual total as if it were per-acre and then
    // multiplied by 80 again, always landing on the band maximum.
    expect(data['annualRentCents']).toBeLessThan(
      80 * LEASE_RENT_PER_ACRE_BAND_CENTS.max,
    );
  });
});

describe('NEG-04 negotiated sale uses the shared lot settlement guard', () => {
  function acceptedOutputState(overrides: Record<string, unknown> = {}): {
    state: FarmState;
    sessionId: string;
    lotId: string;
  } {
    const lot = {
      id: 'LOT-NEG',
      productId: 'corn',
      quantity: 1_000,
      unit: 'bu',
      valueCents: 450_000,
      grade: 'US No. 1',
      ...overrides,
    };
    let state = withLot(base(), lot);
    const opened = invoke('open_negotiation', state, {
      profileId: 'neg-buyer-standard',
      subjectKind: 'output',
      subjectId: 'LOT-NEG',
    });
    expect(opened.code).toBe('OK');
    state = opened.state;
    const session = state.negotiation?.sessions?.[0];
    if (session === undefined) throw new Error('missing session');
    const reservation = session.reservationPriceCents ?? 0;
    const accepted = invoke('make_negotiation_offer', state, {
      sessionId: session.id,
      priceCents: reservation,
      quantity: 100,
      unit: 'bu',
    });
    expect(accepted.code).toBe('ACCEPTED');
    return { state: accepted.state, sessionId: session.id, lotId: 'LOT-NEG' };
  }

  test('a quarantined lot is refused with the shared code and no mutation', () => {
    const accepted = acceptedOutputState();
    const quarantined: FarmState = {
      ...accepted.state,
      inventory: accepted.state.inventory.map((lot) =>
        lot.id === accepted.lotId ? { ...lot, quarantined: true } : lot,
      ) as FarmState['inventory'],
    };
    const refused = invoke('settle_negotiated_sale', quarantined, {
      sessionId: accepted.sessionId,
    });
    expect(refused.code).toBe('LOT_QUARANTINED');
    expect(refused.state).toBe(quarantined);
  });

  test('a pledged lot is refused with the shared lien code', () => {
    const accepted = acceptedOutputState();
    const pledged: FarmState = {
      ...accepted.state,
      programsState: {
        applications: [
          ...(accepted.state.programsState?.applications ?? []),
          `collateral_pledge:${accepted.lotId}`,
        ],
        funds: accepted.state.programsState?.funds ?? {},
      },
    };
    const refused = invoke('settle_negotiated_sale', pledged, {
      sessionId: accepted.sessionId,
    });
    expect(refused.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(refused.state).toBe(pledged);
  });

  test('a clean lot settles once with one balanced posting', () => {
    const accepted = acceptedOutputState();
    const beforeInv = accepted.state.inventory.find(
      (lot) => lot.id === accepted.lotId,
    )?.quantity;
    const beforeCash = accountBalanceCents(accepted.state.ledger, 'cash');
    const settled = invoke('settle_negotiated_sale', accepted.state, {
      sessionId: accepted.sessionId,
    });
    expect(settled.code).toBe('OK');
    const afterInv = settled.state.inventory.find(
      (lot) => lot.id === accepted.lotId,
    )?.quantity;
    expect(afterInv).toBe((beforeInv ?? 0) - 100);
    const revenue = dataOf(settled)['revenueCents'];
    expect(typeof revenue).toBe('number');
    expect(accountBalanceCents(settled.state.ledger, 'cash') - beforeCash).toBe(
      revenue,
    );
    assertLedgerBalanced(settled.state.ledger);
    expect(settled.state.negotiation?.sessions?.[0]?.note).toBe('settled');
    const again = invoke('settle_negotiated_sale', settled.state, {
      sessionId: accepted.sessionId,
    });
    expect(again.code).toBe('ALREADY_SETTLED');
  });
});

describe('NEG-05 reservation threshold follows standing in the farmer favour', () => {
  const baseArgs = {
    seed: SEED,
    sessionId: 'NEG-REL',
    profile: landlordProfile,
    fairPriceCents: 30_000,
    openedDay: 1,
  };

  test('a higher score lowers a buy-side reservation and raises a sell-side one', () => {
    expect(
      seededReservationPriceCents({
        ...baseArgs,
        subjectKind: 'lease',
        relationshipScore: 85,
      }),
    ).toBeLessThan(
      seededReservationPriceCents({
        ...baseArgs,
        subjectKind: 'lease',
        relationshipScore: 50,
      }),
    );
    expect(
      seededReservationPriceCents({
        ...baseArgs,
        subjectKind: 'output',
        relationshipScore: 85,
      }),
    ).toBeGreaterThan(
      seededReservationPriceCents({
        ...baseArgs,
        subjectKind: 'output',
        relationshipScore: 50,
      }),
    );
  });

  test('the visible opening quote still favours the high-standing farmer', () => {
    expect(
      openingCounterQuoteCents({
        ...baseArgs,
        subjectKind: 'lease',
        relationshipScore: 85,
      }),
    ).toBeLessThan(
      openingCounterQuoteCents({
        ...baseArgs,
        subjectKind: 'lease',
        relationshipScore: 50,
      }),
    );
    expect(
      openingCounterQuoteCents({
        ...baseArgs,
        subjectKind: 'output',
        relationshipScore: 85,
      }),
    ).toBeGreaterThan(
      openingCounterQuoteCents({
        ...baseArgs,
        subjectKind: 'output',
        relationshipScore: 50,
      }),
    );
  });

  test('a zero-weight profile is neutral at every score', () => {
    const flat = { ...landlordProfile, relationship_weight_pct: 0 };
    expect(negotiationRelationshipFactor(flat, 85)).toBe(1);
    expect(
      seededReservationPriceCents({
        ...baseArgs,
        profile: flat,
        subjectKind: 'lease',
        relationshipScore: 85,
      }),
    ).toBe(
      seededReservationPriceCents({
        ...baseArgs,
        profile: flat,
        subjectKind: 'lease',
        relationshipScore: 50,
      }),
    );
  });
});

describe('NEG-06 late-bound lease collects a missed installment', () => {
  test('a lease bound on day 2 posts day 1 and day 215 once each', () => {
    const opening = base();
    const noOtherLeases: FarmState = {
      ...opening,
      leases: { agreements: [] },
    };
    const dayTwo: FarmState = {
      ...noOtherLeases,
      clock: { ...noOtherLeases.clock, day: 2 },
    };
    const leaseState = acceptedLeaseState(dayTwo, 26_000, { openedDay: 2 });
    const settled = invoke('settle_negotiated_lease', leaseState.state, {
      sessionId: leaseState.sessionId,
    });
    expect(settled.code).toBe('OK');
    const lease = settled.state.leases?.agreements.at(-1);
    if (lease === undefined) throw new Error('missing bound lease');
    expect(lease.createdDay).toBe(2);
    const installments = lease.installments;
    const beforeRent = accountBalanceCents(settled.state.ledger, 'rent');

    const firstNight = leaseRentNight(
      settled.state,
      nightContext(settled.state),
    );
    expect(accountBalanceCents(firstNight.ledger, 'rent') - beforeRent).toBe(
      installments[0],
    );
    const replay = leaseRentNight(firstNight, nightContext(firstNight));
    expect(accountBalanceCents(replay.ledger, 'rent')).toBe(
      accountBalanceCents(firstNight.ledger, 'rent'),
    );

    const day215: FarmState = {
      ...replay,
      clock: { ...replay.clock, day: 215 },
    };
    const secondNight = leaseRentNight(day215, nightContext(day215));
    expect(accountBalanceCents(secondNight.ledger, 'rent') - beforeRent).toBe(
      installments[0] + installments[1],
    );
    // After the day-1 backfill the remaining contracted rent is the day-215
    // installment only.
    expect(computeNav(firstNight).leaseRentLiability).toBe(installments[1]);
  });
});

describe('NEG-07 lease standing resolves the named landlord', () => {
  const twoLandlordCatalog = {
    ...catalog,
    community: {
      ...catalog.community,
      landlords: [
        ...(catalog.community.landlords ?? []),
        { id: 'landlord-orchard', name: 'Orchard Trust', acres: 80 },
      ],
    },
  };

  test('a caller-named catalog landlord prices the session and binds the lease', () => {
    const state = adjustReputation(
      base(),
      'landlord-orchard',
      30,
      'good dealing',
    );
    const opened = invoke(
      'open_negotiation',
      state,
      {
        profileId: 'neg-landlord-standard',
        counterpartyKind: 'landlord',
        subjectKind: 'lease',
        subjectId: PARCEL_ID,
        counterpartyId: 'landlord-orchard',
      },
      { catalog: twoLandlordCatalog },
    );
    expect(opened.code).toBe('OK');
    expect(dataOf(opened)['resolvedReputationKey']).toBe('landlord-orchard');
    expect(dataOf(opened)['relationshipScore']).toBe(80);
    const session = opened.state.negotiation?.sessions?.[0];
    expect(session?.counterpartyId).toBe('landlord-orchard');
    const accepted = invoke(
      'make_negotiation_offer',
      opened.state,
      { sessionId: session?.id ?? '', priceCents: session?.markCents ?? 0 },
      { catalog: twoLandlordCatalog },
    );
    expect(accepted.code).toBe('ACCEPTED');
    const settled = invoke(
      'settle_negotiated_lease',
      accepted.state,
      { sessionId: session?.id ?? '' },
      { catalog: twoLandlordCatalog },
    );
    expect(settled.code).toBe('OK');
    expect(dataOf(settled)['landlordId']).toBe('landlord-orchard');
  });

  test('an unknown named landlord is rejected without creating a session', () => {
    const state = base();
    const rejected = invoke(
      'open_negotiation',
      state,
      {
        profileId: 'neg-landlord-standard',
        counterpartyKind: 'landlord',
        subjectKind: 'lease',
        subjectId: PARCEL_ID,
        counterpartyId: 'landlord-unknown',
      },
      { catalog: twoLandlordCatalog },
    );
    expect(rejected.code).toBe('UNKNOWN_LANDLORD');
    expect(rejected.state).toBe(state);
  });

  test('the generic landlord key alone does not price a lease subject', () => {
    const genericOnly = adjustReputation(
      base(),
      'landlord',
      30,
      'good dealing',
    );
    const opened = invoke('open_negotiation', genericOnly, {
      profileId: 'neg-landlord-standard',
      counterpartyKind: 'landlord',
      subjectKind: 'lease',
      subjectId: PARCEL_ID,
    });
    expect(opened.code).toBe('OK');
    expect(dataOf(opened)['resolvedReputationKey']).toBe('landlord-hansen');
    expect(dataOf(opened)['relationshipScore']).toBe(50);
    const named = adjustReputation(
      base(),
      'landlord-hansen',
      30,
      'good dealing',
    );
    const namedOpened = invoke('open_negotiation', named, {
      profileId: 'neg-landlord-standard',
      counterpartyKind: 'landlord',
      subjectKind: 'lease',
      subjectId: PARCEL_ID,
    });
    expect(dataOf(namedOpened)['relationshipScore']).toBe(80);
  });
});

describe('NEG-08 accepted sessions appear on the named deadline wall', () => {
  test('an accepted lease session points at the settlement tool', () => {
    const leaseState = acceptedLeaseState(base(), 26_000);
    const deadline = namedDeadlines(leaseState.state, 0, 1).find(
      (item) => item.id === `negotiation:${leaseState.sessionId}:expiry`,
    );
    expect(deadline).toBeDefined();
    expect(deadline?.kind).toBe('negotiation_settlement');
    expect(deadline?.enablingTool).toBe('settle_negotiated_lease');
  });

  test('settling removes the deadline', () => {
    const leaseState = acceptedLeaseState(base(), 26_000);
    const settled = invoke('settle_negotiated_lease', leaseState.state, {
      sessionId: leaseState.sessionId,
    });
    expect(settled.code).toBe('OK');
    expect(
      namedDeadlines(settled.state, 0, 1).some(
        (item) => item.id === `negotiation:${leaseState.sessionId}:expiry`,
      ),
    ).toBe(false);
  });
});

describe('NEG-09 duplicate caller session ids are rejected', () => {
  test('a fresh caller id is accepted and a duplicate is refused', () => {
    const state = base();
    const first = invoke('open_negotiation', state, {
      profileId: 'neg-buyer-standard',
      subjectKind: 'output',
      subjectId: 'corn',
      sessionId: 'NEG-DUP',
    });
    expect(first.code).toBe('OK');
    const duplicate = invoke('open_negotiation', first.state, {
      profileId: 'neg-buyer-standard',
      subjectKind: 'output',
      subjectId: 'corn',
      sessionId: 'NEG-DUP',
    });
    expect(duplicate.code).toBe('ALREADY_EXISTS');
    expect(duplicate.state).toBe(first.state);
  });
});
