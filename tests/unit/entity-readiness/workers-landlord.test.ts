/** Acceptance regressions for the landlord entity-readiness fixes (LAND-01..LAND-14). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { parseNegotiationCatalog } from '../../../src/farmbench/catalog/negotiation.ts';
import { crpPaymentDay } from '../../../src/farmbench/engine/calibrated-finance.ts';
import type { FinanceNightContext } from '../../../src/farmbench/engine/finance/night-context.ts';
import { leaseRentNight } from '../../../src/farmbench/engine/finance/obligations-night.ts';
import { crpRentalNight } from '../../../src/farmbench/engine/finance/transfers-night.ts';
import { advanceFinancialLifecycles } from '../../../src/farmbench/engine/financial-lifecycle.ts';
import {
  leaseAuctionReserveCentsPerAcre,
  neighbourAuctionBids,
  RENT_RENEGOTIATION_EXPIRY_DAYS,
  renegotiateLeaseRent,
  renewLeasesOnNoticeDay,
  rentRenegotiationDeadline,
  scheduleDueLeaseStructureSettlements,
  settleDueCropShare,
} from '../../../src/farmbench/engine/lease-engine.ts';
import { landlordStandingDelta } from '../../../src/farmbench/engine/lease-shared.ts';
import { missedNoticeRecurrenceDay } from '../../../src/farmbench/engine/leases.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import {
  createNegotiationSession,
  negotiationRelationshipFactor,
  seededReservationPriceCents,
} from '../../../src/farmbench/engine/negotiation.ts';
import { namedDeadlines } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  adjustReputation,
  landlordReputationKey,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  assertNavBreakdownReconciles,
  computeDetailedNav,
  environmentalQualityBreakdown,
} from '../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { TOOL_ARG_KEYS_BY_NAME } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { negotiationToolEntries } from '../../../src/farmbench/tools/registry/advanced-systems.ts';
import { publicNegotiationSessions } from '../../../src/farmbench/tools/registry/advanced-systems-negotiation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#workers-landlord]]
const SEED = 'landlord-regression';
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function nightContext(state: FarmState): FinanceNightContext {
  return {
    clock: state.clock,
    seed: SEED,
    inspectionProbability: 0,
  };
}

const landlordProfile = (() => {
  const profile = catalog.negotiation?.profiles.find(
    (candidate) => candidate.id === 'neg-landlord-standard',
  );
  if (profile === undefined) throw new Error('missing landlord profile');
  return profile;
})();

describe('LAND-01 named lessor reachability', () => {
  test('positive: a catalog lessor is addressable and bound to a new lease', () => {
    expect(
      catalog.community.landlords?.some(
        (lessor) => lessor.id === 'landlord-hansen',
      ),
    ).toBe(true);
    const created = invoke('create_lease', base(), {
      parcelId: 'river_bottom_80',
      landlordId: 'landlord-hansen',
    });
    expect(created.code).toBe('OK');
    expect(dataOf(created)['landlordId']).toBe('landlord-hansen');
    const reputation = invoke('get_reputation', created.state, {
      counterpartyId: 'landlord-hansen',
    });
    expect(reputation.code).toBe('OK');
    expect(dataOf(reputation)['score']).toBe(50);
  });

  test('negative: an unknown lessor is rejected without mutation', () => {
    const state = base();
    const rejected = invoke('create_lease', state, {
      parcelId: 'river_bottom_80',
      landlordId: 'landlord-unknown',
    });
    expect(rejected.code).toBe('UNKNOWN_LANDLORD');
    expect(rejected.state).toBe(state);
  });
});

describe('LAND-02 one landlord standing key reaches NAV', () => {
  test('positive: a single resolved key moves the signed NAV bucket', () => {
    const opening = base();
    const standingKey = landlordReputationKey(opening);
    expect(standingKey).toBe('landlord-hansen');
    const state = adjustReputation(opening, standingKey, 35, 'good dealing');
    expect(landlordReputationKey(state)).toBe(standingKey);
    expect(environmentalQualityBreakdown(state).landlordStandingCents).toBe(
      14_000,
    );
    expect(environmentalQualityBreakdown(opening).landlordStandingCents).toBe(
      0,
    );
    assertNavBreakdownReconciles(computeDetailedNav(state, opening));
  });

  test('negative: a named lessor id wins and an unknown lease falls back', () => {
    const state = base();
    const leaseId = state.leases?.agreements[0]?.leaseId ?? '';
    expect(landlordReputationKey(state, leaseId)).toBe('landlord-hansen');
    const named = {
      ...state,
      leases: {
        agreements: (state.leases?.agreements ?? []).map((lease) => ({
          ...lease,
          landlordId: 'landlord-hansen',
        })),
      },
    };
    expect(landlordReputationKey(named, leaseId)).toBe('landlord-hansen');
    expect(landlordReputationKey(named, 'LEASE-UNKNOWN')).toBe('landlord');
  });
});

describe('LAND-03 catalog relationship weight drives terms', () => {
  test('positive: the published 35% weight is resolved and bounded', () => {
    const factor = negotiationRelationshipFactor(landlordProfile, 85);
    expect(factor).toBe(0.878);
    const session = createNegotiationSession({
      seed: SEED,
      sessionId: 'NEG-WEIGHT',
      profile: landlordProfile,
      counterpartyId: 'landlord-hansen',
      subjectKind: 'lease',
      fairPriceCents: 22_500,
      relationshipScore: 85,
      openedYearIndex: 0,
      openedDay: 1,
    });
    expect(
      (session as { relationshipFactor?: number }).relationshipFactor,
    ).toBe(factor);
    const reservation = seededReservationPriceCents({
      seed: SEED,
      sessionId: 'NEG-WEIGHT',
      profile: landlordProfile,
      subjectKind: 'lease',
      fairPriceCents: 22_500,
      relationshipScore: 85,
      openedDay: 1,
    });
    expect(reservation).toBeGreaterThan(0);
  });

  test('negative: zero weight is neutral and an out-of-range profile is rejected', () => {
    expect(
      negotiationRelationshipFactor(
        { ...landlordProfile, relationship_weight_pct: 0 },
        85,
      ),
    ).toBe(1);
    expect(() =>
      parseNegotiationCatalog({
        schema_version: 1,
        profiles: [{ ...landlordProfile, relationship_weight_pct: 101 }],
      }),
    ).toThrow();
  });
});

describe('LAND-04 negotiated lease settlement', () => {
  function acceptedLeaseSession(): FarmState {
    const opened = createNegotiationSession({
      seed: SEED,
      sessionId: 'NEG-LEASE',
      profile: landlordProfile,
      counterpartyId: 'landlord-hansen',
      subjectKind: 'lease',
      subjectId: 'river_bottom_80',
      fairPriceCents: 22_500,
      relationshipScore: 50,
      openedYearIndex: 0,
      openedDay: 1,
    });
    return {
      ...base(),
      negotiation: {
        sessions: [
          {
            ...opened,
            status: 'accepted',
            offers: [
              {
                round: 1,
                by: 'farmer' as const,
                priceCents: 22_500,
                yearIndex: 0,
                day: 1,
              },
            ],
          },
        ],
      },
    };
  }

  test('positive: an accepted lease session creates a bound lease once', () => {
    const state = acceptedLeaseSession();
    const settled = invoke('settle_negotiated_lease', state, {
      sessionId: 'NEG-LEASE',
    });
    expect(settled.code).toBe('OK');
    const lease = dataOf(settled) as {
      sessionId?: string;
      landlordId?: string;
    };
    expect(lease.sessionId).toBe('NEG-LEASE');
    expect(lease.landlordId).toBe('landlord-hansen');
    const again = invoke('settle_negotiated_lease', settled.state, {
      sessionId: 'NEG-LEASE',
    });
    expect(again.code).toBe('ALREADY_SETTLED');
    expect(again.state).toBe(settled.state);
  });

  test('negative: open sessions and non-lease subjects cannot settle', () => {
    const accepted = acceptedLeaseSession();
    const open: FarmState = {
      ...accepted,
      negotiation: {
        sessions: (accepted.negotiation?.sessions ?? []).map((session) => ({
          ...session,
          status: 'open' as const,
        })),
      },
    };
    expect(
      invoke('settle_negotiated_lease', open, { sessionId: 'NEG-LEASE' }).code,
    ).toBe('PRECONDITION_FAILED');
    const wrongSubject: FarmState = {
      ...accepted,
      negotiation: {
        sessions: (accepted.negotiation?.sessions ?? []).map((session) => ({
          ...session,
          subjectKind: 'output' as const,
        })),
      },
    };
    expect(
      invoke('settle_negotiated_lease', wrongSubject, {
        sessionId: 'NEG-LEASE',
      }).code,
    ).toBe('VALIDATION_ERROR');
  });
});

describe('LAND-05 bounded lease economics', () => {
  test('positive: caller rent is ignored and catalog rent is posted', () => {
    const state = base();
    const result = invoke('create_lease', state, {
      parcelId: 'river_bottom_80',
      annualRentCentsPerAcre: 99_999_999,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['ignoredArgs']).toContain('annualRentCentsPerAcre');
    const reserve = leaseAuctionReserveCentsPerAcre({
      purchasePriceCentsPerAcre: 520_000,
      soilClass: 'A',
      commodityCycleIndex: 1,
    });
    // A direct lease clears at the same price the rent auction would settle
    // for this round: the soil/cycle reserve beaten by the top neighbour bid.
    const listing = catalog.landAuctions?.auctions.find(
      (auction) =>
        auction.parcel_id === 'river_bottom_80' && auction.kind === 'rent',
    );
    const clearing =
      neighbourAuctionBids({
        reserveCentsPerAcre: reserve,
        commodityCycleIndex: 1,
        neighbours: state.neighbours.map((neighbour) => ({
          id: neighbour.id,
          standing: neighbour.standing,
          distanceKm: neighbour.distanceKm,
          kind: neighbour.kind,
        })),
        ...(listing === undefined
          ? {}
          : { neighbourBidIncrementPct: listing.neighbour_bid_increment_pct }),
      })[0]?.bidCentsPerAcre ?? reserve;
    expect(data['annualRentCentsPerAcre']).toBe(Math.max(reserve, clearing));
  });

  test('negative: above-fair renegotiation is capped', () => {
    const offer = renegotiateLeaseRent({
      currentAnnualRentCents: 900_000,
      acres: 40,
      commodityCycleIndex: 1,
      landlordScore: 50,
      requestedAnnualRentCents: 99_999_999,
    });
    expect(offer.reason).toBe('ABOVE_FAIR');
    expect(offer.newAnnualRentCents).toBe(
      Math.round(offer.fairAnnualRentCents * 1.1),
    );
  });
});

describe('LAND-06 landlord negotiation standing source', () => {
  test('positive: landlord reputation wins over buyer standing', () => {
    const state = adjustReputation(base(), 'landlord', 30, 'good dealing');
    const result = invoke('open_negotiation', state, {
      profileId: 'neg-landlord-standard',
      counterpartyKind: 'landlord',
      subjectKind: 'input',
      subjectId: 'corn',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['standingSource']).toBe('landlord_reputation');
    expect(dataOf(result)['relationshipScore']).toBe(80);
  });

  test('negative: caller relationshipScore is echoed and ignored', () => {
    const state = adjustReputation(base(), 'landlord', -30, 'poor dealing');
    const result = invoke('open_negotiation', state, {
      profileId: 'neg-landlord-standard',
      counterpartyKind: 'landlord',
      subjectKind: 'input',
      subjectId: 'corn',
      relationshipScore: 100,
    });
    expect(dataOf(result)['ignoredArgs']).toContain('relationshipScore');
    expect(dataOf(result)['relationshipScore']).toBe(20);
  });
});

describe('LAND-07 lease conservation clawback', () => {
  function restrictedState(): FarmState {
    const state = base();
    return {
      ...state,
      clock: { ...state.clock, day: crpPaymentDay() },
      leases: {
        agreements: (state.leases?.agreements ?? []).map((lease) => ({
          ...lease,
          conservationRestriction: {
            code: 'CRP_COVER',
            noticeDay: 185,
            clawbackCents: 25_000,
          },
        })),
      },
      programsState: {
        applications: [
          ...(state.programsState?.applications ?? []),
          'crp:home_place_40',
        ],
        funds: state.programsState?.funds ?? {},
      },
      fields: state.fields.map((field) =>
        field.parcelId === 'home_place_40'
          ? ({
              ...field,
              cropStand: { cropId: 'corn' },
            } as unknown as FarmState['fields'][number])
          : field,
      ),
    };
  }

  test('positive: a leased breach posts a balanced lease clawback', () => {
    const state = restrictedState();
    const next = crpRentalNight(state, nightContext(state));
    expect(
      next.notices.some(
        (notice) => notice.code === 'LEASE_CONSERVATION_BREACH',
      ),
    ).toBe(true);
    expect(next.finance.cashCents).toBe(state.finance.cashCents - 25_000);
    expect(() => assertLedgerBalanced(next.ledger)).not.toThrow();
  });

  test('negative: an unrestricted leased CRP parcel is rejected at enrollment', () => {
    const state = base();
    const result = invoke('enroll_crp', state, { parcelId: 'home_place_40' });
    expect(result.code).toBe('LEASE_REQUIRED');
    expect(result.state).toBe(state);
  });
});

describe('LAND-09 late rent docks standing once', () => {
  function cashless(): FarmState {
    const state = base();
    return {
      ...state,
      clock: { ...state.clock, day: 215 },
      finance: {
        ...state.finance,
        cashCents: 0,
        operatingLineCents: 0,
        debtCents: 0,
      },
    };
  }

  test('positive: a shortfall docks the resolved landlord exactly once', () => {
    const state = cashless();
    const next = leaseRentNight(state, nightContext(state));
    const standingKey = landlordReputationKey(state);
    expect(standingKey).toBe('landlord-hansen');
    expect(
      (next.reputation?.counterparties[standingKey]?.score ?? 50) -
        (state.reputation?.counterparties[standingKey]?.score ?? 50),
    ).toBe(-4);
    const leaseId = state.leases?.agreements[0]?.leaseId ?? '';
    expect(next.programsState?.applications).toContain(
      `lease:${leaseId}:late:0:215`,
    );
    const again = leaseRentNight(next, nightContext(next));
    expect(again.reputation?.counterparties[standingKey]?.score).toBe(
      next.reputation?.counterparties[standingKey]?.score,
    );
  });

  test('negative: timely rent leaves standing unchanged', () => {
    const state = base();
    const next = leaseRentNight(state, nightContext(state));
    expect(
      next.reputation?.counterparties[landlordReputationKey(state)]?.score,
    ).toBe(50);
    expect(landlordStandingDelta(true, true)).toBe(1);
  });
});

describe('LAND-10 negotiation expiry in observation deadlines', () => {
  function withSession(status: 'open' | 'accepted'): FarmState {
    const state = base();
    return {
      ...state,
      negotiation: {
        sessions: [
          {
            id: 'NEG-DEADLINE',
            counterpartyId: 'landlord-hansen',
            counterpartyKind: 'landlord',
            subjectKind: 'lease',
            status,
            openedYearIndex: 0,
            openedDay: 1,
            expiresYearIndex: 0,
            expiresDay: 15,
            maxRounds: 5,
            offers: [],
          },
        ],
      },
    };
  }

  test('positive: an open offer publishes its expiry with an enabling tool', () => {
    const deadline = namedDeadlines(withSession('open'), 0, 1).find(
      (item) => item.id === 'negotiation:NEG-DEADLINE:expiry',
    );
    expect(deadline).toBeDefined();
    expect(deadline?.kind).toBe('negotiation_expiry');
    expect(deadline?.enablingTool).toBe('get_negotiation_status');
  });

  test('positive: an accepted session publishes its settlement deadline', () => {
    const deadline = namedDeadlines(withSession('accepted'), 0, 1).find(
      (item) => item.id === 'negotiation:NEG-DEADLINE:expiry',
    );
    expect(deadline).toBeDefined();
    expect(deadline?.kind).toBe('negotiation_settlement');
    expect(deadline?.enablingTool).toBe('settle_negotiated_lease');
  });

  test('negative: a settled session is not published', () => {
    const settled = withSession('accepted');
    settled.negotiation = {
      sessions: (settled.negotiation?.sessions ?? []).map((session) => ({
        ...session,
        note: 'settled' as const,
      })),
    };
    expect(
      namedDeadlines(settled, 0, 1).some(
        (item) => item.id === 'negotiation:NEG-DEADLINE:expiry',
      ),
    ).toBe(false);
  });
});

describe('LAND-11 lease invariants', () => {
  test('positive: opening leases pass and renewal days are helper-derived', () => {
    expect(() => assertStateInvariants(base())).not.toThrow();
    expect(missedNoticeRecurrenceDay(365)).toBe(185);
  });

  test('negative: duplicate lease ids and vanished rent are rejected', () => {
    const state = base();
    const lease = state.leases?.agreements[0];
    if (lease === undefined) throw new Error('missing opening lease');
    expect(() =>
      assertStateInvariants({
        ...state,
        leases: { agreements: [lease, lease] },
      }),
    ).toThrow(/duplicate lease IDs/);
    expect(() =>
      assertStateInvariants({
        ...state,
        leases: {
          agreements: [{ ...lease, installments: [0, 0], annualRentCents: 0 }],
        },
      }),
    ).toThrow(/missing rent installment/);
  });
});

describe('LAND-12 owner-only lease binding', () => {
  test('positive: an omitted manager is the owner and may bind', () => {
    expect(
      invoke('create_lease', base(), { parcelId: 'river_bottom_80' }).code,
    ).toBe('OK');
  });

  test('negative: a non-owner manager is rejected without mutation', () => {
    const state = base();
    const result = invoke('create_lease', state, {
      parcelId: 'river_bottom_80',
      managerId: 'W-foreman',
    });
    expect(result.code).toBe('UNAUTHORIZED_BINDING');
    expect(result.state).toBe(state);
    expect(dataOf(result)['enablingTool']).toBe('assign_report');
  });
});

describe('LAND-13 documented negotiation tool symbol', () => {
  test('positive: the named export resolves to live negotiation entries', () => {
    expect(negotiationToolEntries.map((entry) => entry.tool.name)).toContain(
      'get_negotiation_status',
    );
  });

  test('negative: the alias does not expose unrelated domains', () => {
    expect(
      negotiationToolEntries.every(
        (entry) => entry.tool.domain === 'negotiation',
      ),
    ).toBe(true);
  });
});

describe('LAND-14 lease-status schema and notice helpers', () => {
  test('positive: lease_id is an accepted schema alias', () => {
    expect(TOOL_ARG_KEYS_BY_NAME['get_lease_status']).toContain('lease_id');
    const leaseId = base().leases?.agreements[0]?.leaseId ?? '';
    const result = invoke('get_lease_status', base(), { lease_id: leaseId });
    expect(result.code).toBe('OK');
  });

  test('negative: an unknown lease id is rejected', () => {
    expect(
      invoke('get_lease_status', base(), { lease_id: 'LEASE-NOPE' }).code,
    ).toBe('UNKNOWN_LEASE');
  });
});

describe('LAND-08 pending rent renegotiations have a decided path and a deadline', () => {
  function leasedState() {
    const created = invoke('create_lease', base(), {
      parcelId: 'river_bottom_80',
    });
    const leaseId = dataOf(created)['leaseId'];
    if (typeof leaseId !== 'string' || leaseId.length === 0) {
      throw new TypeError('missing lease id');
    }
    return { state: created.state, leaseId };
  }

  test('one canonical request tool persists a pending request with a deadline (negotiate_lease is an alias)', () => {
    const { state, leaseId } = leasedState();
    const expected = rentRenegotiationDeadline(
      state.clock.yearIndex,
      state.clock.day,
      RENT_RENEGOTIATION_EXPIRY_DAYS,
    );
    const auction = invoke('request_rent_renegotiation', state, { leaseId });
    expect(auction.code).toBe('OK');
    // `negotiate_lease` resolves to the same canonical handler, and the
    // per-year cap now refuses a second request for the same lease-year.
    const community = invoke('negotiate_lease', auction.state, { leaseId });
    expect(community.code).toBe('ALREADY_RENEGOTIATED_THIS_YEAR');
    const requests = community.state.landAuctions?.renegotiations ?? [];
    expect(requests).toHaveLength(1);
    for (const request of requests) {
      expect(request.status).toBe('pending');
      expect(request.decisionDueYearIndex).toBe(expected.yearIndex);
      expect(request.decisionDueDay).toBe(expected.day);
    }
    assertStateInvariants(community.state);
  });

  test('decide_rent_renegotiation prices acceptance once and refuses a second answer', () => {
    const { state, leaseId } = leasedState();
    const requested = invoke('request_rent_renegotiation', state, { leaseId });
    const request = dataOf(requested)['request'] as {
      readonly id: string;
      readonly proposedRentCents: number;
    };
    const decided = invoke('decide_rent_renegotiation', requested.state, {
      requestId: request.id,
      decision: 'accept',
    });
    expect(decided.code).toBe('OK');
    expect(dataOf(decided)['status']).toBe('accepted');
    const updatedRequest = decided.state.landAuctions?.renegotiations?.[0];
    expect(updatedRequest?.status).toBe('accepted');
    expect(updatedRequest?.decidedDay).toBe(decided.state.clock.day);
    const agreement = (decided.state.leases?.agreements ?? []).find(
      (entry) => entry.leaseId === leaseId,
    );
    expect(agreement?.annualRentCents).toBe(request.proposedRentCents);
    const parcel = decided.state.land.parcels.find(
      (entry) => entry.parcelId === agreement?.parcelId,
    );
    expect(parcel?.annualRentCents).toBe(request.proposedRentCents);
    const again = invoke('decide_rent_renegotiation', decided.state, {
      requestId: request.id,
      decision: 'refuse',
    });
    expect(again.code).toBe('ALREADY_DECIDED');
    assertStateInvariants(decided.state);
  });

  test('the Night sweep expires an unanswered request at its deadline', () => {
    const { state, leaseId } = leasedState();
    const requested = invoke('request_rent_renegotiation', state, { leaseId });
    const request = requested.state.landAuctions?.renegotiations?.[0];
    if (request === undefined) throw new TypeError('missing request');
    const dueYearIndex = request.decisionDueYearIndex ?? 0;
    const dueDay = request.decisionDueDay ?? 1;
    const clock = {
      ...requested.state.clock,
      yearIndex: dueYearIndex,
      day: dueDay,
    };
    const swept = advanceFinancialLifecycles(requested.state, clock);
    expect(swept.state.landAuctions?.renegotiations?.[0]?.status).toBe(
      'expired',
    );
    expect(swept.expiredRenegotiationIds).toContain(request.id);
    const decided = invoke('decide_rent_renegotiation', swept.state, {
      requestId: request.id,
      decision: 'accept',
    });
    expect(decided.code).toBe('EXPIRED');
  });
});

describe('LL-C1 decide_rent_renegotiation is dispatchable through validation', () => {
  const tool = findTool('decide_rent_renegotiation');

  test('positive: the closed schema advertises requestId and decision', () => {
    expect(tool).toBeDefined();
    if (tool === undefined) return;
    expect(
      validateToolArgs(tool, { requestId: 'r1', decision: 'accept' }).ok,
    ).toBe(true);
    expect(
      validateToolArgs(tool, { requestId: 'r1', decision: 'bogus' }).ok,
    ).toBe(false);
  });

  test('positive: a validated request and accept change the rent', () => {
    const created = invoke('create_lease', base(), {
      parcelId: 'river_bottom_80',
    });
    const leaseId = dataOf(created)['leaseId'] as string;
    const requested = invoke('request_rent_renegotiation', created.state, {
      leaseId,
    });
    expect(requested.code).toBe('OK');
    const request = dataOf(requested)['request'] as { id: string };
    expect(
      validateToolArgs(tool!, {
        requestId: request.id,
        decision: 'accept',
      }).ok,
    ).toBe(true);
    const decided = invoke('decide_rent_renegotiation', requested.state, {
      requestId: request.id,
      decision: 'accept',
    });
    expect(decided.code).toBe('OK');
    expect(dataOf(decided)['status']).toBe('accepted');
  });
});

describe('LL-C2 share settlement authority', () => {
  test('positive: flex settles once and a second schedule is ALREADY_SETTLED', () => {
    const created = invoke('create_lease', base(), {
      parcelId: 'river_bottom_80',
      structure: 'flex',
    });
    expect(created.code).toBe('OK');
    const leaseId = dataOf(created)['leaseId'] as string;
    const first = invoke('settle_crop_share', created.state, { leaseId });
    expect(first.code).toBe('OK');
    const second = invoke('settle_crop_share', first.state, { leaseId });
    expect(second.code).toBe('ALREADY_SETTLED');
  });

  test('negative: a passive crop-share lease owes a due obligation at day 215', () => {
    const created = invoke('create_lease', base(), {
      parcelId: 'river_bottom_80',
      structure: 'crop_share',
    });
    expect(created.code).toBe('OK');
    const leaseId = dataOf(created)['leaseId'] as string;
    const key = landlordReputationKey(created.state, leaseId);
    const before = created.state.reputation?.counterparties?.[key]?.score ?? 50;
    const clock = { ...created.state.clock, day: 215, phase: 'night' as const };
    let state = { ...created.state, clock };
    state = scheduleDueLeaseStructureSettlements(state, clock);
    state = settleDueCropShare(state, clock);
    expect(
      state.notices.some(
        (notice) => notice.code === 'CROP_SHARE_SETTLEMENT_BLOCKED',
      ),
    ).toBe(true);
    expect(state.reputation?.counterparties?.[key]?.score ?? 50).toBeLessThan(
      before,
    );
  });
});

describe('LL-H3 terminate_lease requires a notice and settles', () => {
  test('negative: no notice is refused with give_lease_notice', () => {
    const created = invoke('create_lease', base(), {
      parcelId: 'river_bottom_80',
    });
    const leaseId = dataOf(created)['leaseId'] as string;
    const refused = invoke('terminate_lease', created.state, { leaseId });
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(refused)['enablingTool']).toBe('give_lease_notice');
  });

  test('positive: a notice then termination docks standing once', () => {
    const created = invoke('create_lease', base(), {
      parcelId: 'river_bottom_80',
    });
    const leaseId = dataOf(created)['leaseId'] as string;
    const noticed = invoke('give_lease_notice', created.state, { leaseId });
    expect(noticed.code).toBe('OK');
    const key = landlordReputationKey(noticed.state, leaseId);
    const before = noticed.state.reputation?.counterparties?.[key]?.score ?? 50;
    const terminated = invoke('terminate_lease', noticed.state, { leaseId });
    expect(terminated.code).toBe('OK');
    expect(
      terminated.state.reputation?.counterparties?.[key]?.score ?? 50,
    ).toBeLessThan(before);
  });
});

describe('LL-H5 a refused renewal ends possession', () => {
  test('standing below 15 refuses renewal when no notice was filed', () => {
    const opening = base();
    const leaseId = opening.leases?.agreements[0]?.leaseId ?? '';
    const key = landlordReputationKey(opening, leaseId);
    const hostile = adjustReputation(opening, key, -60, 'hostile');
    const clock = {
      ...hostile.clock,
      yearIndex: 0,
      day: 185,
      phase: 'night' as const,
    };
    const renewed = renewLeasesOnNoticeDay(hostile, clock);
    const agreement = renewed.leases?.agreements.find(
      (entry) => entry.leaseId === leaseId,
    );
    expect(agreement?.renewalRefusedYearIndex).toBe(0);
    expect(agreement?.pendingRenewalAnnualRentCents).toBeUndefined();
  });
});

describe('LL-M1 lease_pasture binds the named lessor', () => {
  test('positive: a default pasture lease is bound to landlord-hansen', () => {
    const leased = invoke('lease_pasture', base(), {
      acres: 10,
      rateCentsPerAcre: 25_000,
    });
    expect(leased.code).toBe('OK');
    expect(dataOf(leased)['landlordId']).toBe('landlord-hansen');
  });

  test('negative: an unknown landlord is rejected', () => {
    const leased = invoke('lease_pasture', base(), {
      acres: 10,
      rateCentsPerAcre: 25_000,
      landlordId: 'landlord-unknown',
    });
    expect(leased.code).toBe('UNKNOWN_LANDLORD');
  });
});

describe('LL-M2 lease mutations are owner-only', () => {
  for (const name of [
    'lease_pasture',
    'give_lease_notice',
    'terminate_lease',
    'enroll_crp',
  ]) {
    test(`${name} rejects a non-owner manager without mutation`, () => {
      const state = base();
      const result = invoke(name, state, {
        leaseId: state.leases?.agreements[0]?.leaseId ?? '',
        parcelId: 'home_place_40',
        acres: 10,
        rateCentsPerAcre: 25_000,
        managerId: 'W-foreman',
      });
      expect(result.code).toBe('UNAUTHORIZED_BINDING');
      expect(result.state).toBe(state);
    });
  }
});

describe('LL-M4 lease negotiations use the landlord profile', () => {
  test('negative: a mismatched profileId is rejected', () => {
    const result = invoke('open_negotiation', base(), {
      profileId: 'neg-supplier-standard',
      subjectKind: 'lease',
      subjectId: 'river_bottom_80',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(dataOf(result)['expectedProfileId']).toBe('neg-landlord-standard');
  });

  test('positive: a lease open resolves the landlord counterparty kind', () => {
    const result = invoke('open_negotiation', base(), {
      counterpartyKind: 'supplier',
      subjectKind: 'lease',
      subjectId: 'river_bottom_80',
    });
    expect(result.code).toBe('OK');
    const session = dataOf(result)['session'] as { counterpartyKind?: string };
    expect(session.counterpartyKind).toBe('landlord');
  });
});

describe('LL-M6 create_lease prices landlord standing', () => {
  test('positive: trusted standing yields a lower direct lease rent', () => {
    const neutral = invoke('create_lease', base(), {
      parcelId: 'river_bottom_80',
    });
    const trustedState = adjustReputation(
      base(),
      'landlord-hansen',
      50,
      'trusted',
    );
    const trusted = invoke('create_lease', trustedState, {
      parcelId: 'river_bottom_80',
    });
    expect(trusted.code).toBe('OK');
    expect(dataOf(trusted)['annualRentCentsPerAcre'] as number).toBeLessThan(
      dataOf(neutral)['annualRentCentsPerAcre'] as number,
    );
  });

  test('negative: hostile standing below 15 is refused', () => {
    const hostile = adjustReputation(base(), 'landlord-hansen', -50, 'hostile');
    const result = invoke('create_lease', hostile, {
      parcelId: 'river_bottom_80',
    });
    expect(result.code).toBe('LANDLORD_REFUSED');
  });
});

describe('LL-M7 negotiated lease carries the requested structure', () => {
  function acceptedLeaseState(): FarmState {
    const opened = createNegotiationSession({
      seed: SEED,
      sessionId: 'NEG-STRUCT',
      profile: landlordProfile,
      counterpartyId: 'landlord-hansen',
      subjectKind: 'lease',
      subjectId: 'river_bottom_80',
      fairPriceCents: 22_500,
      relationshipScore: 50,
      openedYearIndex: 0,
      openedDay: 1,
    });
    return {
      ...base(),
      negotiation: {
        sessions: [
          {
            ...opened,
            status: 'accepted',
            offers: [
              {
                round: 1,
                by: 'farmer' as const,
                priceCents: 22_500,
                yearIndex: 0,
                day: 1,
              },
            ],
          },
        ],
      },
    };
  }

  test('positive: an accepted session with structure flex settles a flex lease', () => {
    const settled = invoke('settle_negotiated_lease', acceptedLeaseState(), {
      sessionId: 'NEG-STRUCT',
      structure: 'flex',
    });
    expect(settled.code).toBe('OK');
    expect(dataOf(settled)['structure']).toBe('flex');
  });

  test('negative: an unknown structure is rejected before mutation', () => {
    const state = acceptedLeaseState();
    const rejected = invoke('settle_negotiated_lease', state, {
      sessionId: 'NEG-STRUCT',
      structure: 'bogus',
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect(rejected.state).toBe(state);
  });
});

describe('LL-M9 negotiation observability', () => {
  test('a session with one offer reports roundsRemaining and nextEnablingTool', () => {
    const opened = createNegotiationSession({
      seed: SEED,
      sessionId: 'NEG-OBS',
      profile: landlordProfile,
      counterpartyId: 'landlord-hansen',
      subjectKind: 'lease',
      subjectId: 'river_bottom_80',
      fairPriceCents: 22_500,
      relationshipScore: 50,
      openedYearIndex: 0,
      openedDay: 1,
    });
    const withOffer = {
      ...opened,
      offers: [
        {
          round: 1,
          by: 'farmer' as const,
          priceCents: 22_500,
          yearIndex: 0,
          day: 1,
        },
      ],
    };
    const view = publicNegotiationSessions({
      ...base(),
      negotiation: { sessions: [withOffer] },
    })[0];
    expect(view?.roundsRemaining).toBe(opened.maxRounds - 1);
    expect(view?.nextEnablingTool).toBe('make_negotiation_offer');
  });
});

describe('LL-L1 negotiationToolEntries includes reopen_negotiation', () => {
  test('positive: reopen_negotiation is in the negotiation view', () => {
    expect(negotiationToolEntries.map((entry) => entry.tool.name)).toContain(
      'reopen_negotiation',
    );
  });
});
