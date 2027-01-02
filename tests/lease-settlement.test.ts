/** Acceptance tests for lease clawback, scoped flex rent and negotiation reopen. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../src/farmbench/engine/clock.ts';
import {
  crpPaymentDay,
  crpRentalNight,
} from '../src/farmbench/engine/finance/transfers-night.ts';
import { advanceFinancialLifecycles } from '../src/farmbench/engine/financial-lifecycle.ts';
import {
  applyLeaseClawback,
  createLeaseAgreement,
  settleDueCropShare,
} from '../src/farmbench/engine/lease-engine.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
  postLedgerEntry,
} from '../src/farmbench/engine/ledger.ts';
import { recordLienRelease } from '../src/farmbench/engine/lender.ts';
import { createNegotiationSession } from '../src/farmbench/engine/negotiation.ts';
import { createCropStand } from '../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';

// @lat: [[unit-root#Top-level tests#lease-settlement]]
const catalog = await loadCatalogBundle();
const PARCEL = 'crp_ready_strip_35';
const YEAR = 1;
const CURRENT_TICK = YEAR * 365 * 4 + 99 * 4;

function base(): FarmState {
  return buildStartingState(catalog);
}

function leasedState(cropId: string, code = 'CRP_COVER'): FarmState {
  const state = base();
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  const lease = createLeaseAgreement({
    leaseId: 'LEASE-CLAW',
    acres: 35,
    annualRentCentsPerAcre: 1000,
    parcelId: PARCEL,
    conservationRestriction: {
      code,
      noticeDay: 185,
      clawbackCents: 25_000,
    },
  });
  return {
    ...state,
    clock: { ...state.clock, yearIndex: YEAR, day: 100, ticks: CURRENT_TICK },
    land: {
      parcels: [
        ...state.land.parcels,
        {
          parcelId: PARCEL,
          acres: 35,
          soilClass: 'C',
          tenure: 'leased' as const,
          annualRentCents: 35_000,
        },
      ],
    },
    fields: state.fields.map((candidate) =>
      candidate.id === field.id
        ? {
            ...candidate,
            parcelId: PARCEL,
            cropStand: {
              ...createCropStand({
                cropId,
                baseTempC: 10,
                gddTarget: 1200,
                plantingDay: 100,
                plantingYear: YEAR,
                populationFactor: 0.95,
                seedQuality: 0.95,
                soilClassMultiplier: 1,
                plantingFitness: 1,
                yieldPotentialPerAcre: 180,
                yieldUnit: 'bu/ac',
                valuation: {
                  kind: 'annual',
                  referencePriceCentsPerUnit: 500,
                  harvestCostCentsPerUnit: 50,
                  expectedCutsPerYear: 1,
                  standLifeYears: 1,
                  establishmentCostCentsPerAcre: 1000,
                },
              }),
              stage: 'mature',
            },
          }
        : candidate,
    ),
    leases: { agreements: [lease] },
    programsState: {
      applications: [`crp:${PARCEL}`],
      funds: {},
    },
    finance: { ...state.finance, cashCents: 0 },
  };
}

function withSale(
  state: FarmState,
  memo: string,
  amountCents: number,
  tick: number,
): FarmState {
  const postingClock = clockAtTick(tick);
  return {
    ...state,
    ledger: postLedgerEntry(
      state.ledger,
      { ...state.clock, ...postingClock },
      memo,
      [
        { accountId: 'cash', direction: 'debit', amountCents },
        { accountId: 'crop_sales', direction: 'credit', amountCents },
      ],
    ),
  };
}

function tool(name: string) {
  const definition = findTool(name);
  if (definition === undefined) throw new Error(`missing tool ${name}`);
  return definition;
}

describe('lease settlement', () => {
  test('clawback posts the full amount with an accounts-payable leg on short cash', () => {
    const state = leasedState('corn');
    const beforeFines = accountBalanceCents(state.ledger, 'fines');
    const beforePayable = accountBalanceCents(state.ledger, 'accounts_payable');
    const next = applyLeaseClawback(state, 'LEASE-CLAW', state.clock);
    expect(accountBalanceCents(next.ledger, 'fines') - beforeFines).toBe(
      25_000,
    );
    expect(
      accountBalanceCents(next.ledger, 'accounts_payable') - beforePayable,
    ).toBe(25_000);
    expect(next.ledger.postings.length).toBe(state.ledger.postings.length + 1);
    assertLedgerBalanced(next.ledger);
    expect(
      next.notices.some(
        (notice) => notice.code === 'LEASE_CONSERVATION_BREACH',
      ),
    ).toBe(true);
    const repeated = applyLeaseClawback(next, 'LEASE-CLAW', state.clock);
    expect(repeated.ledger.postings.length).toBe(next.ledger.postings.length);
  });

  test('CRP breach posts a clawback only for the cover restriction and a cash crop', () => {
    const ctx = {
      clock: clockAtTick((YEAR * 365 + crpPaymentDay() - 1) * 4),
      seed: 'lease-settlement',
      inspectionProbability: 0.1,
    };
    const cover = crpRentalNight(leasedState('cover_mix'), ctx);
    expect(
      cover.ledger.postings.filter((posting) =>
        posting.memo.startsWith('Lease conservation breach'),
      ),
    ).toHaveLength(0);
    expect(cover.programsState?.applications).toContain(`crp:${PARCEL}`);

    const otherCode = crpRentalNight(
      leasedState('corn', 'HUNTING_SAFETY'),
      ctx,
    );
    expect(
      otherCode.ledger.postings.filter((posting) =>
        posting.memo.startsWith('Lease conservation breach'),
      ),
    ).toHaveLength(0);

    const breached = crpRentalNight(leasedState('corn'), ctx);
    expect(
      breached.ledger.postings.filter((posting) =>
        posting.memo.startsWith('Lease conservation breach'),
      ),
    ).toHaveLength(1);
    expect(breached.programsState?.applications).not.toContain(`crp:${PARCEL}`);
  });

  test('flex rent uses current-year leased-field revenue, not the whole crop-sales account', () => {
    const lease = createLeaseAgreement({
      leaseId: 'LEASE-FLEX',
      acres: 35,
      annualRentCentsPerAcre: 1000,
      annualRentCents: 100_000,
      parcelId: 'LEASE-PARCEL',
      structure: 'flex',
    });
    let state = base();
    state = {
      ...state,
      clock: { ...state.clock, yearIndex: YEAR, day: 100, ticks: CURRENT_TICK },
      leases: { agreements: [lease] },
      fields: [
        {
          ...(state.fields[0] as FarmState['fields'][number]),
          id: 'F-900',
          parcelId: 'LEASE-PARCEL',
          gridRef: {
            ...(state.fields[0] as FarmState['fields'][number]).gridRef!,
            fieldId: 'F-900',
          },
        },
      ],
      workOrders: [
        {
          id: 'WO-FLEX',
          operation: 'harvest',
          effectData: { kind: 'harvest_crop' },
          fieldId: 'F-900',
          acres: 35,
          machineId: null,
          operatorId: null,
          priority: 1,
          createdTick: CURRENT_TICK,
          dueDay: null,
          status: 'complete',
          progressPct: 100,
          totalDistanceKm: 0,
          remainingDistanceKm: 0,
          areaRateAcH: 1,
          startedTick: CURRENT_TICK,
          lastProgressTick: CURRENT_TICK,
          pausedReason: null,
          pausedDay: null,
          pausedYearIndex: null,
        } as unknown as FarmState['workOrders'][number],
      ],
      inventory: [
        {
          id: 'L-WO-FLEX',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 60_000,
        },
        ...state.inventory,
      ],
    };
    state = withSale(
      state,
      'Harvest L-WO-FLEX on F-900',
      500_000,
      CURRENT_TICK,
    );
    state = withSale(
      state,
      'Harvest L-WO-OTHER on F-010',
      900_000,
      CURRENT_TICK,
    );
    state = withSale(state, 'Harvest L-WO-FLEX on F-900', 800_000, 0);

    const result = tool('settle_crop_share').invoke(state, {
      leaseId: 'LEASE-FLEX',
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['revenueCents']).toBe(500_000);
    const scheduledId = data['scheduledId'] as string;
    expect(
      result.state.programsState?.funds?.[
        `cropshare_${scheduledId}_revenueCents`
      ],
    ).toBe(500_000);
    const status = tool('get_lease_status').invoke(result.state, {
      leaseId: 'LEASE-FLEX',
    });
    expect(status.code).toBe('OK');
    const flexRow = (
      status.data as { leases: readonly Record<string, unknown>[] }
    ).leases[0];
    expect(flexRow?.['settlements']).toEqual([
      expect.objectContaining({
        scheduledId,
        structure: 'flex',
        quotedLandlordCents: 300_000,
      }),
    ]);

    state = withSale(
      result.state,
      'Unrelated crop sale on F-010',
      5_000_000,
      CURRENT_TICK,
    );
    const beforeRent = accountBalanceCents(state.ledger, 'rent');
    const settled = settleDueCropShare(state, state.clock);
    expect(accountBalanceCents(settled.ledger, 'rent') - beforeRent).toBe(
      300_000,
    );
    assertLedgerBalanced(settled.ledger);
  });

  test('reopening an expired negotiation keeps the same session id', async () => {
    const profile = catalog.negotiation?.profiles?.find(
      (candidate) => candidate.counterparty_kind === 'landlord',
    );
    if (profile === undefined) throw new Error('missing landlord profile');
    const state = base();
    const opened = createNegotiationSession({
      seed: 'lease-settlement',
      sessionId: 'NEG-LEASE-REOPEN',
      profile,
      counterpartyId: 'landlord',
      subjectKind: 'lease',
      fairPriceCents: 100_000,
      openedYearIndex: state.clock.yearIndex,
      openedDay: state.clock.day,
    });
    const withSession: FarmState = {
      ...state,
      negotiation: { sessions: [opened] },
    };
    const expired = advanceFinancialLifecycles(
      withSession,
      clockAtTick(
        ((opened.expiresYearIndex ?? 0) * 365 + (opened.expiresDay ?? 1)) * 4,
      ),
    ).state;
    expect(expired.negotiation?.sessions?.[0]?.status).toBe('expired');

    const reopened = tool('reopen_negotiation').invoke(
      expired,
      { sessionId: 'NEG-LEASE-REOPEN' },
      { seed: 'lease-settlement', catalog },
    );
    expect(reopened.code).toBe('OK');
    const session = reopened.state.negotiation?.sessions?.[0];
    expect(session?.id).toBe('NEG-LEASE-REOPEN');
    expect(session?.status).toBe('open');
    expect(session?.offers).toHaveLength(0);
    expect(session?.expiresYearIndex).toBe(
      (reopened.data as Record<string, number | undefined>)['expiresYearIndex'],
    );
    expect(clockAtTick(CURRENT_TICK).yearIndex).toBe(YEAR);
  });

  test('crop-share settlement is a status line item that reconciles to the ledger', () => {
    const lease = createLeaseAgreement({
      leaseId: 'LEASE-CS',
      acres: 35,
      annualRentCentsPerAcre: 1000,
      annualRentCents: 35_000,
      parcelId: 'LEASE-CS-PARCEL',
      structure: 'crop_share',
    });
    const state: FarmState = {
      ...base(),
      clock: {
        ...base().clock,
        yearIndex: YEAR,
        day: 100,
        ticks: CURRENT_TICK,
      },
      leases: { agreements: [lease] },
      fields: [
        {
          ...(base().fields[0] as FarmState['fields'][number]),
          id: 'F-CS',
          parcelId: 'LEASE-CS-PARCEL',
          gridRef: {
            ...(base().fields[0] as FarmState['fields'][number]).gridRef!,
            fieldId: 'F-CS',
          },
        },
      ],
      inventory: [
        ...base().inventory,
        {
          id: 'L-CS',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 50_000,
          fieldId: 'F-CS',
        },
      ],
    };
    const scheduled = tool('settle_crop_share').invoke(state, {
      leaseId: 'LEASE-CS',
      lotId: 'L-CS',
      quantity: 100,
    });
    expect(scheduled.code).toBe('OK');
    const scheduledData = scheduled.data as Record<string, unknown>;
    const scheduledId = scheduledData['scheduledId'] as string;
    const landlordCents = scheduledData['landlordCents'] as number;
    expect(landlordCents).toBeGreaterThan(0);

    const status = tool('get_lease_status').invoke(scheduled.state, {
      leaseId: 'LEASE-CS',
    });
    expect(status.code).toBe('OK');
    const row = (status.data as { leases: readonly Record<string, unknown>[] })
      .leases[0];
    expect(row?.['settlements']).toEqual([
      expect.objectContaining({
        scheduledId,
        structure: 'crop_share',
        inventoryLotId: 'L-CS',
        quantity: 100,
        quotedLandlordCents: landlordCents,
      }),
    ]);

    const beforeRent = accountBalanceCents(scheduled.state.ledger, 'rent');
    const settled = settleDueCropShare(scheduled.state, scheduled.state.clock);
    expect(accountBalanceCents(settled.ledger, 'rent') - beforeRent).toBe(
      landlordCents,
    );
    expect(
      settled.ledger.postings.some(
        (posting) =>
          posting.memo === 'Crop-share landlord LEASE-CS' &&
          posting.entries.some(
            (entry) =>
              entry.accountId === 'rent' && entry.amountCents === landlordCents,
          ),
      ),
    ).toBe(true);
    expect(settled.scheduled.some((item) => item.id === scheduledId)).toBe(
      false,
    );
    assertLedgerBalanced(settled.ledger);
  });

  test('release_lien refuses without a posted payoff and names pay_off_lien', () => {
    const state = base();
    const parcelId = state.land.parcels[0]?.parcelId ?? 'PARCEL-LEASE';
    const pledged: FarmState = {
      ...state,
      programsState: {
        applications: [`collateral_pledge:${parcelId}`],
        funds: {},
      },
    };
    const refused = tool('release_lien').invoke(pledged, {
      collateralId: parcelId,
    });
    expect(refused.code).toBe('PAYOFF_REQUIRED');
    expect(refused.data).toMatchObject({
      collateralId: parcelId,
      enablingTool: 'pay_off_lien',
    });
    expect(refused.state).toBe(pledged);
    expect(() =>
      recordLienRelease([`collateral_pledge:${parcelId}`], parcelId, 0),
    ).toThrow(/payoff artifact required/);
    expect(
      recordLienRelease(
        [`collateral_pledge:${parcelId}`, `lender_payoff:${parcelId}`],
        parcelId,
        0,
      ),
    ).toContain(`lien_release:${parcelId}`);
  });

  test('sell_land names pay_off_lien before payoff and release_lien after', () => {
    const state = base();
    const parcelId = 'PARCEL-OWNED-PAYOFF';
    const owned: FarmState = {
      ...state,
      land: {
        parcels: [
          ...state.land.parcels,
          {
            parcelId,
            acres: 10,
            soilClass: 'loam',
            tenure: 'owned' as const,
            annualRentCents: null,
            marketValueCents: 5_000_000,
          },
        ],
      },
      programsState: {
        applications: [`collateral_pledge:${parcelId}`],
        funds: {},
      },
    };
    const beforePayoff = tool('sell_land').invoke(owned, { parcelId });
    expect(beforePayoff.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(beforePayoff.data).toMatchObject({
      parcelId,
      enablingTool: 'pay_off_lien',
    });

    const payoffPosted: FarmState = {
      ...owned,
      programsState: {
        applications: [
          `collateral_pledge:${parcelId}`,
          `lender_payoff:${parcelId}`,
        ],
        funds: {},
      },
    };
    const afterPayoff = tool('sell_land').invoke(payoffPosted, { parcelId });
    expect(afterPayoff.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(afterPayoff.data).toMatchObject({
      parcelId,
      enablingTool: 'release_lien',
    });
  });
});
