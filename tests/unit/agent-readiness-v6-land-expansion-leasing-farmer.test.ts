/**
 * Regression coverage for the agent-readiness v6 land-expansion/leasing-farmer
 * findings LAND-01..LAND-06.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import {
  COVENANT_COLLATERAL_SALE_MARKER,
  covenantMarkerKey,
  withCovenantMarker,
} from '../../src/farmbench/engine/credit.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  covenantInputsFromState,
  covenantResults,
  underwritingInputsFromState,
} from '../../src/farmbench/engine/lender.ts';
import { landlordReputationKey } from '../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import {
  findTool,
  listTools,
  providerVisibleTools,
  resolveToolName,
} from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'land-expansion-v6';

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function withClock(
  state: FarmState,
  yearIndex: number,
  day: number,
): FarmState {
  return {
    ...state,
    clock: clockAtTick((yearIndex * 365 + day - 1) * 4 + 3),
  };
}

describe('LAND-01 one canonical rent-renegotiation registration', () => {
  test('negotiate_lease is an alias of request_rent_renegotiation, not a second tool', () => {
    const names = listTools().map((tool) => tool.name);
    expect(names).not.toContain('negotiate_lease');
    expect(names).toContain('request_rent_renegotiation');
    expect(resolveToolName('negotiate_lease')).toBe(
      'request_rent_renegotiation',
    );
    // The alias resolves to the same handler; the canonical entry still
    // appears exactly once in the provider-visible surface.
    expect(
      providerVisibleTools().filter(
        (tool) => tool.action === 'request_rent_renegotiation',
      ).length,
    ).toBe(2); // canonical tool + its alias entry (same handler)
    expect(findTool('negotiate_lease')?.invoke).toBe(
      findTool('request_rent_renegotiation')?.invoke,
    );
  });

  test('calling both names does not create two pending requests', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const leaseId = session.run.state.leases?.agreements[0]?.leaseId ?? '';
    const first = await invokeTool(session, 'request_rent_renegotiation', {
      leaseId,
    });
    expect(first.code).toBe('OK');
    const second = await invokeTool(session, 'negotiate_lease', { leaseId });
    expect(second.code).toBe('ALREADY_RENEGOTIATED_THIS_YEAR');
    expect(
      session.run.state.landAuctions?.renegotiations?.filter(
        (request) => request.leaseId === leaseId,
      ),
    ).toHaveLength(1);
  });
});

describe('LAND-02 rent renegotiation is engine-priced and capped', () => {
  test('caller-proposed rent is ignored; acceptance applies the engine fair rent', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession({
      ...run,
      state: { ...run.state, clock: clockAtTick(19 * 4) },
    });
    const leaseId = session.run.state.leases?.agreements[0]?.leaseId ?? '';
    const originalRent =
      session.run.state.leases?.agreements[0]?.annualRentCents ?? 0;
    const requested = await invokeTool(session, 'request_rent_renegotiation', {
      leaseId,
      // A fabricated lowball number must not become the agreed rent.
      proposedRentCents: 1,
    });
    expect(requested.code).toBe('OK');
    expect(dataOf(requested)['ignoredArgs']).toContain('proposedRentCents');
    const request = dataOf(requested)['request'] as {
      id: string;
      proposedRentCents: number;
    };
    const decided = await invokeTool(session, 'decide_rent_renegotiation', {
      requestId: request.id,
      decision: 'accept',
    });
    expect(decided.code).toBe('OK');
    const updated = session.run.state.leases?.agreements[0];
    expect(updated?.annualRentCents).toBe(request.proposedRentCents);
    expect(updated?.annualRentCents).not.toBe(1);
    expect(updated?.lastRenegotiatedYearIndex).toBe(
      session.run.state.clock.yearIndex,
    );
    expect(originalRent).toBeGreaterThan(0);
  });

  test('a second request in the same year is refused and rent is unchanged', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession({
      ...run,
      state: { ...run.state, clock: clockAtTick(19 * 4) },
    });
    const leaseId = session.run.state.leases?.agreements[0]?.leaseId ?? '';
    const first = await invokeTool(session, 'request_rent_renegotiation', {
      leaseId,
    });
    expect(first.code).toBe('OK');
    const request = dataOf(first)['request'] as { id: string };
    await invokeTool(session, 'decide_rent_renegotiation', {
      requestId: request.id,
      decision: 'accept',
    });
    const rentAfterFirst =
      session.run.state.leases?.agreements[0]?.annualRentCents ?? 0;
    const second = await invokeTool(session, 'request_rent_renegotiation', {
      leaseId,
    });
    expect(second.code).toBe('ALREADY_RENEGOTIATED_THIS_YEAR');
    expect(session.run.state.leases?.agreements[0]?.annualRentCents).toBe(
      rentAfterFirst,
    );
  });

  test('fair rent is anchored to the lease base rent, not the mutated rent', () => {
    const run = createRun({ seed: SEED });
    expect(run).toBeDefined();
    const state = base();
    const leaseId = state.leases?.agreements[0]?.leaseId ?? '';
    const agreement = state.leases?.agreements[0];
    expect(agreement?.baseAnnualRentCents).toBe(agreement?.annualRentCents);
    const requested = invoke(
      'request_rent_renegotiation',
      withClock(state, 0, 20),
      { leaseId },
    );
    expect(requested.code).toBe('OK');
    const request = dataOf(requested)['request'] as { id: string };
    const decided = invoke(
      'decide_rent_renegotiation',
      withClock(requested.state, 0, 20),
      { requestId: request.id, decision: 'accept' },
    );
    expect(decided.code).toBe('OK');
    const renegotiated = decided.state.leases?.agreements[0];
    expect(renegotiated?.baseAnnualRentCents).toBe(agreement?.annualRentCents);
    // Reset landlord standing so only the rent anchor is under test.
    const standingKey = landlordReputationKey(decided.state, leaseId);
    const nextYearBase = withClock(decided.state, 1, 20);
    const nextYear = {
      ...nextYearBase,
      reputation: {
        counterparties: {
          ...nextYearBase.reputation.counterparties,
          [standingKey]: {
            ...(nextYearBase.reputation.counterparties[standingKey] ?? {}),
            score: 50,
          },
        },
      },
    };
    const second = invoke('request_rent_renegotiation', nextYear, { leaseId });
    expect(second.code).toBe('OK');
    const secondRequest = dataOf(second)['request'] as {
      id: string;
      proposedRentCents: number;
    };
    const firstRequest = dataOf(requested)['request'] as {
      proposedRentCents: number;
    };
    // Anchored to the base rent and same standing: the offered rent repeats
    // instead of ratcheting down from the already-renegotiated rent.
    expect(secondRequest.proposedRentCents).toBe(
      firstRequest.proposedRentCents,
    );
  });
});

describe('LAND-03 terminate_lease retires the field', () => {
  test('terminating a lease removes its field and parcel and passes invariants', () => {
    const run = createRun({ seed: SEED });
    const state = base();
    const leaseId = state.leases?.agreements[0]?.leaseId ?? '';
    const fieldId = state.fields[0]?.id ?? '';
    const noticed = invoke('give_lease_notice', state, { leaseId });
    expect(noticed.code).toBe('OK');
    const terminated = invoke('terminate_lease', noticed.state, { leaseId });
    expect(terminated.code).toBe('OK');
    expect(terminated.state.fields.some((field) => field.id === fieldId)).toBe(
      false,
    );
    expect(
      terminated.state.land.parcels.some(
        (parcel) => parcel.parcelId === 'home_place_40',
      ),
    ).toBe(false);
    assertStateInvariants(terminated.state);
    expect(run).toBeDefined();
    const planting = invoke('plant_field', terminated.state, {
      fieldId,
      crop: 'corn',
      seed_units: 100,
    });
    expect(planting.code).toBe('UNKNOWN_FIELD');
  });

  test('a leased parcel with no live lease is rejected by the invariant sweep', () => {
    const state = base();
    const orphaned: FarmState = {
      ...state,
      leases: {
        agreements: (state.leases?.agreements ?? []).map((agreement) => ({
          ...agreement,
          terminated: true,
        })),
      },
    };
    expect(() => assertStateInvariants(orphaned)).toThrow(
      /has no active lease/,
    );
  });
});

describe('LAND-04 collateral-sale covenant has a live writer and breach path', () => {
  test('a recorded collateral-sale marker breaches the covenant and is reported', () => {
    const state = base();
    const marked = withCovenantMarker(state, COVENANT_COLLATERAL_SALE_MARKER);
    expect(
      marked.programsState?.applications?.includes(
        covenantMarkerKey(
          COVENANT_COLLATERAL_SALE_MARKER,
          marked.clock.yearIndex,
        ),
      ),
    ).toBe(true);
    const inputs = covenantInputsFromState(marked, computeNav(marked).total);
    expect(inputs.collateralSoldWithoutConsent).toBe(true);
    const breached = covenantResults(inputs).find(
      (row) => row.covenant === 'no_collateral_sale_without_consent',
    );
    expect(breached?.breached).toBe(true);
  });
});

describe('LAND-05 owned parcels are pledgeable so the sell_land lien guard is reachable', () => {
  function ownedParcelState(): FarmState {
    const state = base();
    return {
      ...state,
      land: {
        parcels: [
          ...state.land.parcels,
          {
            parcelId: 'PARCEL-OWNED-V6',
            acres: 10,
            soilClass: 'loam',
            tenure: 'owned' as const,
            annualRentCents: null,
            marketValueCents: 5_000_000,
          },
        ],
      },
    };
  }

  test('pledging an owned parcel makes sell_land refuse until the lien is released', () => {
    const state = ownedParcelState();
    const pledge = invoke('pledge_collateral', state, {
      collateralId: 'PARCEL-OWNED-V6',
    });
    expect(pledge.code).toBe('OK');
    const blocked = invoke('sell_land', pledge.state, {
      parcelId: 'PARCEL-OWNED-V6',
    });
    expect(blocked.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    const paid = invoke('pay_off_lien', pledge.state, {
      collateralId: 'PARCEL-OWNED-V6',
    });
    expect(paid.code).toBe('OK');
    const released = invoke('release_lien', paid.state, {
      collateralId: 'PARCEL-OWNED-V6',
    });
    expect(released.code).toBe('OK');
    const sold = invoke('sell_land', released.state, {
      parcelId: 'PARCEL-OWNED-V6',
    });
    expect(sold.code).not.toBe('SALE_REQUIRES_LIEN_RELEASE');
  });

  test('an unpledged owned parcel is not blocked by the lien guard', () => {
    const state = ownedParcelState();
    const sold = invoke('sell_land', state, { parcelId: 'PARCEL-OWNED-V6' });
    expect(sold.code).not.toBe('SALE_REQUIRES_LIEN_RELEASE');
  });
});

describe('LAND-06 underwriting screen uses total debt and real DSCR', () => {
  test('a large land mortgage screens the commercial underwriting and blocks government-direct', () => {
    const run = createRun({ seed: SEED });
    expect(run).toBeDefined();
    const state = base();
    const withTermLoan: FarmState = {
      ...state,
      finance: {
        ...state.finance,
        debtCents: 0,
        termLoans: [
          {
            id: 'land-mortgage-v6',
            balanceCents: 20_000_000,
            annualInterestBps: 500,
            dueYearIndex: 0,
            dueDay: 200,
          },
        ],
      },
    };
    const nav = Math.max(0, computeNav(withTermLoan).total);
    const inputs = underwritingInputsFromState(withTermLoan, nav);
    expect(inputs.debtToAsset).toBeGreaterThan(0.7);
    const blocked = invoke('request_credit', withTermLoan, {
      product: 'government_direct',
      amountCents: 500_000,
    });
    expect(blocked.code).toBe('CREDIT_DENIED');
    expect(dataOf(blocked)['commercialScreen']).toBe(
      'debt_to_asset_above_0_70',
    );
  });

  test('an unlevered farm has no debt-to-asset screen', () => {
    const state = base();
    const nav = Math.max(0, computeNav(state).total);
    const inputs = underwritingInputsFromState(state, nav);
    expect(inputs.debtToAsset).toBe(0);
    expect(inputs.dscr).toBeGreaterThan(1);
  });
});
