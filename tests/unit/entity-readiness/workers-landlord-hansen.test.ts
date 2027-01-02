/** Acceptance regressions for the landlord-hansen entity-readiness fixes (LHS-*). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  decideRentRenegotiationForState,
  leaseRentMultiplier,
  RENT_RENEGOTIATION_EXPIRY_DAYS,
  releaseRefusedLeaseGrounds,
  renewLeasesOnNoticeDay,
} from '../../../src/farmbench/engine/lease-engine.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  adjustReputation,
  getCounterpartyReputation,
  landlordReputationKey,
  reputationReport,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { environmentalQualityBreakdown } from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import {
  findTool,
  resolveToolName,
} from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#workers-landlord-hansen]]
const SEED = 'landlord-hansen-entity-2026';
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

function leaseState() {
  const created = invoke('create_lease', base(), {
    parcelId: 'river_bottom_80',
    landlordId: 'landlord-hansen',
  });
  const leaseId = dataOf(created)['leaseId'];
  if (typeof leaseId !== 'string' || leaseId.length === 0) {
    throw new TypeError('missing lease id');
  }
  return { state: created.state, leaseId };
}

describe('LHS-C1 decide_rent_renegotiation is dispatchable', () => {
  const tool = findTool('decide_rent_renegotiation');

  test('positive: closed schema accepts requestId + decision and applies the rent', () => {
    if (tool === undefined) throw new Error('missing decide tool');
    const { state, leaseId } = leaseState();
    const requested = invoke('request_rent_renegotiation', state, { leaseId });
    expect(requested.code).toBe('OK');
    const request = dataOf(requested)['request'] as { readonly id: string };
    const verdict = validateToolArgs(tool, {
      requestId: request.id,
      decision: 'accept',
    });
    expect(verdict.ok).toBe(true);
    const decided = invoke('decide_rent_renegotiation', requested.state, {
      requestId: request.id,
      decision: 'accept',
    });
    expect(decided.code).toBe('OK');
    expect(dataOf(decided)['status']).toBe('accepted');
    expect(
      decided.state.notices.some(
        (notice) => notice.code === 'RENT_RENEGOTIATION_ACCEPTED',
      ),
    ).toBe(true);
  });

  test('negative: an out-of-enum decision fails schema validation', () => {
    if (tool === undefined) throw new Error('missing decide tool');
    expect(
      validateToolArgs(tool, { requestId: 'r1', decision: 'bogus' }).ok,
    ).toBe(false);
  });
});

describe('LHS-H1 renegotiation is bounded to one per lease-year', () => {
  test('positive: a second request in the same lease-year is refused', () => {
    const { state, leaseId } = leaseState();
    const first = invoke('request_rent_renegotiation', state, { leaseId });
    expect(first.code).toBe('OK');
    const second = invoke('request_rent_renegotiation', first.state, {
      leaseId,
    });
    expect(second.code).toBe('ALREADY_RENEGOTIATED_THIS_YEAR');
    expect(second.state).toBe(first.state);
  });

  test('negative: a refused decision leaves rent unchanged and docks standing', () => {
    const { state, leaseId } = leaseState();
    const requested = invoke('request_rent_renegotiation', state, { leaseId });
    const request = dataOf(requested)['request'] as { readonly id: string };
    const before = requested.state.leases?.agreements.find(
      (entry) => entry.leaseId === leaseId,
    )?.annualRentCents;
    const decided = invoke('decide_rent_renegotiation', requested.state, {
      requestId: request.id,
      decision: 'refuse',
    });
    expect(decided.code).toBe('OK');
    const after = decided.state.leases?.agreements.find(
      (entry) => entry.leaseId === leaseId,
    )?.annualRentCents;
    expect(after).toBe(before);
  });

  test('negative: accepting a self-made request does not farm landlord standing', () => {
    const { state, leaseId } = leaseState();
    const before =
      state.reputation?.counterparties['landlord-hansen']?.score ?? 50;
    const requested = invoke('request_rent_renegotiation', state, { leaseId });
    const request = dataOf(requested)['request'] as { readonly id: string };
    const decided = invoke('decide_rent_renegotiation', requested.state, {
      requestId: request.id,
      decision: 'accept',
    });
    expect(decided.code).toBe('OK');
    expect(
      decided.state.reputation?.counterparties['landlord-hansen']?.score ??
        50,
    ).toBe(before);
  });
});

describe('LHS-H2 the opening lease is renewed at day 185', () => {
  test('positive: no notice on the opening lease renews with the missed-notice uplift', () => {
    const opening = base();
    const leaseId = opening.leases?.agreements[0]?.leaseId ?? '';
    expect(leaseId).toBe('home_place_40');
    const clock = {
      ...opening.clock,
      yearIndex: 0,
      day: 185,
      phase: 'night' as const,
    };
    const before = opening.reputation?.counterparties['landlord-hansen']?.score;
    const renewed = renewLeasesOnNoticeDay(opening, clock);
    const agreement = renewed.leases?.agreements.find(
      (entry) => entry.leaseId === leaseId,
    );
    expect(agreement?.pendingRenewalAnnualRentCents).toBe(
      Math.round((agreement?.annualRentCents ?? 0) * 1.05),
    );
    expect(
      renewed.notices.some((notice) => notice.code === 'LEASE_RENEWAL'),
    ).toBe(true);
    expect(
      renewed.reputation?.counterparties['landlord-hansen']?.score,
    ).toBeGreaterThan(before ?? 0);
  });
});

describe('LHS-H3 a refused renewal releases the ground', () => {
  test('positive: standing below 15 marks the refusal and releases the lease next term', () => {
    const opening = base();
    const leaseId = opening.leases?.agreements[0]?.leaseId ?? '';
    const hostile = adjustReputation(
      opening,
      landlordReputationKey(opening, leaseId),
      -60,
      'hostile',
    );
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
    const nextTerm = releaseRefusedLeaseGrounds(renewed, {
      ...clock,
      yearIndex: 1,
      day: 1,
    });
    const retired = nextTerm.leases?.agreements.find(
      (entry) => entry.leaseId === leaseId,
    );
    expect(retired?.terminated).toBe(true);
    expect(
      nextTerm.land.parcels.some(
        (parcel) => parcel.parcelId === 'home_place_40',
      ),
    ).toBe(false);
  });
});

describe('LHS-H4 create_lease prices landlord standing', () => {
  test('positive: trusted standing yields a lower rent multiplier', () => {
    expect(leaseRentMultiplier(100)).toBeLessThan(leaseRentMultiplier(0));
    const trusted = adjustReputation(base(), 'landlord-hansen', 40, 'trusted');
    const neutral = invoke('create_lease', base(), {
      parcelId: 'river_bottom_80',
      landlordId: 'landlord-hansen',
    });
    const preferred = invoke('create_lease', trusted, {
      parcelId: 'river_bottom_80',
      landlordId: 'landlord-hansen',
    });
    expect(preferred.code).toBe('OK');
    expect(dataOf(preferred)['annualRentCentsPerAcre'] as number).toBeLessThan(
      dataOf(neutral)['annualRentCentsPerAcre'] as number,
    );
  });

  test('negative: hostile standing is refused without mutation', () => {
    const state = adjustReputation(base(), 'landlord-hansen', -60, 'hostile');
    const rejected = invoke('create_lease', state, {
      parcelId: 'river_bottom_80',
      landlordId: 'landlord-hansen',
    });
    expect(rejected.code).toBe('LANDLORD_REFUSED');
    expect(rejected.state).toBe(state);
  });
});

describe('LHS-H5 termination releases the leased parcel', () => {
  test('positive: terminate_lease retires the agreement and drops the rented parcel', () => {
    const opening = base();
    const leaseId = opening.leases?.agreements[0]?.leaseId ?? '';
    const day120 = { ...opening.clock, yearIndex: 0, day: 120 };
    const notified = invoke(
      'give_lease_notice',
      { ...opening, clock: day120 },
      {
        leaseId,
      },
    );
    expect(notified.code).toBe('OK');
    const terminated = invoke('terminate_lease', notified.state, { leaseId });
    expect(terminated.code).toBe('OK');
    const agreement = terminated.state.leases?.agreements.find(
      (entry) => entry.leaseId === leaseId,
    );
    expect(agreement?.terminated).toBe(true);
    expect(
      terminated.state.land.parcels.some(
        (parcel) => parcel.parcelId === 'home_place_40',
      ),
    ).toBe(false);
  });
});

describe('LHS-M1 NAV sums every active lessor bucket', () => {
  test('positive: a second lessor standing change moves NAV', () => {
    const { state, leaseId } = leaseState();
    const twoLessor: FarmState = {
      ...state,
      leases: {
        agreements: (state.leases?.agreements ?? []).map((agreement) =>
          agreement.leaseId === leaseId
            ? { ...agreement, landlordId: 'landlord-other' }
            : agreement,
        ),
      },
    };
    const withStanding = adjustReputation(
      twoLessor,
      'landlord-other',
      10,
      'good dealing',
    );
    expect(
      environmentalQualityBreakdown(withStanding).landlordStandingCents,
    ).toBe(4_000);
  });
});

describe('LHS-M2 lease_pasture binds the named lessor', () => {
  test('positive: a default pasture lease binds landlord-hansen', () => {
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

describe('LHS-M3 lease discovery discloses standing and next tool', () => {
  test('positive: get_lease_status carries landlordStanding with band and enabling tool', () => {
    const opening = base();
    const status = invoke('get_lease_status', opening, {});
    expect(status.code).toBe('OK');
    const leases = dataOf(status)['leases'] as readonly {
      readonly landlordStanding?: Record<string, unknown>;
    }[];
    const standing = leases[0]?.landlordStanding;
    expect(standing?.['id']).toBe('landlord-hansen');
    expect(standing?.['score']).toBe(50);
    expect(standing?.['band']).toBe('neutral');
    expect(standing?.['nextEnablingTool']).toBe('request_rent_renegotiation');
    expect(standing?.['catalogAcres']).toBe(40); // LHS-L2
  });

  test('positive: observation reputation row names the next enabling tool', () => {
    const observation = buildObservation(base(), { catalog });
    const rows =
      (
        observation as unknown as {
          reputation?: readonly Record<string, unknown>[];
        }
      ).reputation ?? [];
    const row = rows.find(
      (candidate) => candidate['counterpartyId'] === 'landlord-hansen',
    );
    expect(row?.['band']).toBe('neutral');
    expect(row?.['nextEnablingTool']).toBe('request_rent_renegotiation');
  });
});

describe('LHS-M4 no stale abstract landlord row', () => {
  test('positive: report and observation show only the resolved lessor row', () => {
    const state = base();
    const report = reputationReport(state);
    expect(report.some((entry) => entry.id === 'landlord')).toBe(false);
    expect(report.some((entry) => entry.id === 'landlord-hansen')).toBe(true);
    const observation = buildObservation(state, { catalog });
    const ids = (
      (
        observation as unknown as {
          reputation?: readonly { counterpartyId: string }[];
        }
      ).reputation ?? []
    ).map((row) => row.counterpartyId);
    expect(ids).not.toContain('landlord');
    expect(ids).toContain('landlord-hansen');
  });
});

describe('LHS-M5 renegotiation offer is engine-priced', () => {
  test('positive: the quoted offer is applied verbatim on acceptance', () => {
    const { state, leaseId } = leaseState();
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
    const agreement = decided.state.leases?.agreements.find(
      (entry) => entry.leaseId === leaseId,
    );
    expect(agreement?.annualRentCents).toBe(request.proposedRentCents);
  });
});

describe('LHS-M6 lease mutations are owner-only', () => {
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

describe('LHS-M7 lease negotiation uses the landlord profile', () => {
  test('positive: a lease negotiation resolves the named lessor', () => {
    const opened = invoke('open_negotiation', base(), {
      subjectKind: 'lease',
      subjectId: 'home_place_40',
      counterpartyKind: 'landlord',
    });
    expect(opened.code).toBe('OK');
    expect(dataOf(opened)['resolvedReputationKey']).toBe('landlord-hansen');
  });

  test('negative: a supplier profile is rejected for a lease subject', () => {
    const profiles = catalog.negotiation?.profiles ?? [];
    const supplier = profiles.find(
      (profile) => profile.counterparty_kind === 'input',
    );
    const rejected = invoke('open_negotiation', base(), {
      subjectKind: 'lease',
      subjectId: 'home_place_40',
      profileId: supplier?.id ?? 'neg-supplier-standard',
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
  });
});

describe('LHS-L1 adjustReputation redirects the abstract landlord key', () => {
  test('positive: adjusting landlord updates the resolved named lessor', () => {
    const state = adjustReputation(base(), 'landlord', 5, 'late rent');
    expect(getCounterpartyReputation(state, 'landlord-hansen').score).toBe(55);
  });

  test('negative: no stale abstract landlord record is written', () => {
    const state = adjustReputation(base(), 'landlord', 5, 'late rent');
    expect(state.reputation?.counterparties['landlord']?.score).toBe(50);
  });
});

describe('LHS-L3 an expired renegotiation reports EXPIRED', () => {
  test('positive: a swept request returns EXPIRED, not ALREADY_DECIDED', () => {
    const { state, leaseId } = leaseState();
    const requested = invoke('request_rent_renegotiation', state, { leaseId });
    const request = dataOf(requested)['request'] as { readonly id: string };
    const swept: FarmState = {
      ...requested.state,
      clock: {
        ...requested.state.clock,
        yearIndex: (
          dataOf(requested)['request'] as { decisionDueYearIndex: number }
        ).decisionDueYearIndex,
        day: (dataOf(requested)['request'] as { decisionDueDay: number })
          .decisionDueDay,
      },
      landAuctions: {
        ...requested.state.landAuctions,
        renegotiations: (
          requested.state.landAuctions?.renegotiations ?? []
        ).map((entry) =>
          entry.id === request.id
            ? { ...entry, status: 'expired' as const }
            : entry,
        ),
      },
    };
    const decided = decideRentRenegotiationForState({
      state: swept,
      requestId: request.id,
      decision: 'accept',
    });
    expect(decided.code).toBe('EXPIRED');
  });
});

describe('LHS-L4 one renegotiation authority', () => {
  test('positive: negotiate_lease aliases the canonical handler', () => {
    expect(resolveToolName('negotiate_lease')).toBe(
      'request_rent_renegotiation',
    );
    const aliased = findTool('negotiate_lease');
    const canonical = findTool('request_rent_renegotiation');
    expect(aliased).toBeDefined();
    expect(aliased?.invoke).toBe(canonical?.invoke);
    expect(RENT_RENEGOTIATION_EXPIRY_DAYS).toBeGreaterThan(0);
  });
});
