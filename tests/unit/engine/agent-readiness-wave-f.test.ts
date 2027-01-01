/** Wave F regression tests: leases, NAV capital buckets, insurance and margin wiring. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { insuranceSettlementNight } from '../../../src/farmbench/engine/finance/insurance-night.ts';
import { advanceFinancialLifecycles } from '../../../src/farmbench/engine/financial-lifecycle.ts';
import {
  createLeaseAgreement,
  payableLeaseInstallmentCents,
  renewLeasesOnNoticeDay,
} from '../../../src/farmbench/engine/lease-engine.ts';
import { landlordReputationKey } from '../../../src/farmbench/engine/reputation.ts';
import {
  assertNavBreakdownReconciles,
  computeNav,
  forcedLiquidationBreakdown,
  navAssetTotalCents,
  terminalSettlementPayout,
} from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { landAuctionsToolEntries } from '../../../src/farmbench/tools/registry/land-auctions.ts';
import { leasesToolEntries } from '../../../src/farmbench/tools/registry/leases.ts';

// @lat: [[unit-engine#Engine unit tests#agent-readiness-wave-f]]
/** Invokes a registry tool by name. */
function invoke(
  entries: typeof leasesToolEntries,
  state: FarmState,
  name: string,
  args: unknown,
  catalog?: unknown,
) {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.tool.invoke(
    state,
    args,
    catalog === undefined ? undefined : ({ catalog } as never),
  );
}

describe('tenant lease structures and validation', () => {
  test('structure and precomputed rent survive creation and grazing installments are positive', () => {
    const lease = createLeaseAgreement({
      leaseId: 'LEASE-GRAZE',
      acres: 1,
      annualRentCentsPerAcre: 0,
      annualRentCents: 500_000,
      structure: 'grazing',
    });
    expect(lease.structure).toBe('grazing');
    expect(lease.annualRentCents).toBe(500_000);
    expect(lease.installments).toEqual([250_000, 250_000]);
    expect(payableLeaseInstallmentCents(lease, 1)).toBe(250_000);
    // A zero-acre / zero-rent cash-rent lease is refused at the engine
    // boundary instead of poisoning the rent-obligation invariant.
    expect(() =>
      createLeaseAgreement({
        leaseId: 'LEASE-ZERO',
        acres: 0,
        annualRentCentsPerAcre: 0,
      }),
    ).toThrow();
    expect(() =>
      createLeaseAgreement({
        leaseId: 'LEASE-FREE',
        acres: 40,
        annualRentCentsPerAcre: 0,
        structure: 'fixed',
      }),
    ).toThrow(/positive annual rent/);
    expect(payableLeaseInstallmentCents(lease, 1)).toBe(250_000);
    const share = createLeaseAgreement({
      leaseId: 'LEASE-SHARE',
      acres: 40,
      annualRentCentsPerAcre: 20_000,
      structure: 'crop_share',
    });
    expect(payableLeaseInstallmentCents(share, 1)).toBe(0);
  });

  test('create_lease rejects a missing parcel and materializes a leased field', async () => {
    const run = await createRun({ seed: 'wave-f-lease' });
    const rejected = invoke(
      leasesToolEntries,
      run.state,
      'create_lease',
      { acres: 80, annualRentCentsPerAcre: 20_000 },
      run.catalog,
    );
    expect(rejected.code).toBe('VALIDATION_ERROR');

    const created = invoke(
      leasesToolEntries,
      run.state,
      'create_lease',
      { parcelId: 'hill_quarter_160', acres: 160 },
      run.catalog,
    );
    expect(created.code).toBe('OK');
    expect(created.state.fields.length).toBe(run.state.fields.length + 1);
    expect(
      created.state.land.parcels.some(
        (parcel) =>
          parcel.parcelId === 'hill_quarter_160' && parcel.tenure === 'leased',
      ),
    ).toBe(true);
    const lease = created.state.leases?.agreements.at(-1);
    expect(lease?.structure).toBe('fixed');
    expect(lease?.annualRentCents).toBeGreaterThan(0);
  });

  test('lease_pasture persists AUM rent with a grazing structure', async () => {
    const run = await createRun({ seed: 'wave-f-pasture' });
    const grazed = invoke(leasesToolEntries, run.state, 'lease_pasture', {
      animalUnitMonths: 100,
      rateCentsPerAum: 5_000,
    });
    expect(grazed.code).toBe('OK');
    // The per-AUM band scales by the beef AUM footprint (1.2355 acres), so the
    // clamped minimum rate is 24,500 x 1.2355 = 30,270c per AUM.
    expect(grazed.data).toMatchObject({ annualRentCents: 3_027_000 });
    const lease = grazed.state.leases?.agreements.at(-1);
    expect(lease?.structure).toBe('grazing');
    expect(lease?.installments).toEqual([1_513_500, 1_513_500]);
  });

  test('notice and termination tools drive the renewal reader', async () => {
    const run = await createRun({ seed: 'wave-f-notice' });
    const status = invoke(leasesToolEntries, run.state, 'get_lease_status', {});
    expect(status.code).toBe('OK');
    const leases = (status.data as { leases: readonly unknown[] }).leases;
    expect(leases.length).toBeGreaterThan(0);

    const leaseId = run.state.leases?.agreements[0]?.leaseId ?? 'LEASE-1';
    const notice = invoke(leasesToolEntries, run.state, 'give_lease_notice', {
      leaseId,
      filedDay: 100,
    });
    expect(notice.code).toBe('OK');
    expect(
      (notice.data as { ignoredArgs?: readonly string[] }).ignoredArgs,
    ).toContain('filedDay');
    expect(
      notice.state.programsState?.applications?.some((entry) =>
        entry.startsWith(`lease_notice:${leaseId}:${run.state.clock.day}`),
      ),
    ).toBe(true);

    const terminated = invoke(leasesToolEntries, run.state, 'terminate_lease', {
      leaseId,
    });
    expect(terminated.code).toBe('OK');
    expect(
      terminated.state.leases?.agreements.find(
        (candidate) => candidate.leaseId === leaseId,
      )?.terminated,
    ).toBe(true);
  });

  test('renewal applies quoted rent and a hostile landlord refuses renewal', async () => {
    const run = await createRun({ seed: 'wave-f-renew' });
    const original = run.state.leases?.agreements[0];
    expect(original).toBeDefined();
    const lease = original!;
    const clock = { ...run.state.clock, day: 185, phase: 'night' as const };
    const landlordKey = landlordReputationKey(
      {
        ...run.state,
        leases: {
          agreements: [{ ...lease, parcelId: 'hill_quarter_160' }],
        },
      } as FarmState,
      lease.leaseId,
    );
    const state: FarmState = {
      ...run.state,
      clock,
      leases: {
        agreements: [{ ...lease, parcelId: 'hill_quarter_160' }],
      },
      reputation: {
        ...(run.state.reputation ?? {}),
        counterparties: {
          ...(run.state.reputation?.counterparties ?? {}),
          [landlordKey]: { score: 80 },
        },
      },
    } as FarmState;
    const renewed = renewLeasesOnNoticeDay(state, clock);
    const after = renewed.leases?.agreements[0];
    // The renewal rent starts the next term; the expiring term still bills
    // its signed annual rent and installments.
    expect(after?.annualRentCents).toBe(lease.annualRentCents);
    expect(after?.pendingRenewalAnnualRentCents).not.toBe(
      lease.annualRentCents,
    );
    const pending = after?.pendingRenewalAnnualRentCents ?? 0;
    expect(pending).toBeGreaterThan(0);

    const hostile = renewLeasesOnNoticeDay(
      {
        ...state,
        reputation: {
          ...(state.reputation ?? {}),
          counterparties: {
            [landlordKey]: { score: 5 },
          },
        },
      } as FarmState,
      clock,
    );
    expect(hostile.leases?.agreements[0]?.pendingRenewalAnnualRentCents ?? lease.annualRentCents).toBe(
      lease.annualRentCents,
    );
  });
});

describe('NAV capital buckets and settlement', () => {
  test('automation, sensor and water-right buckets reconcile in both bases', async () => {
    const run = await createRun({ seed: 'wave-f-nav' });
    const base = computeNav(run.state);
    const enhanced: FarmState = {
      ...run.state,
      sensors: [
        {
          id: 'S-1',
          sensorId: 'soil_moisture_probe',
          kind: 'soil_moisture',
          installedYearIndex: 0,
          installedDay: 1,
          active: true,
        },
      ],
      water: {
        rights: [
          {
            id: 'WR-1',
            sourceType: 'well',
            acres: 10,
            annualLimitMl: 100,
            usedMl: 0,
          },
        ],
      },
      extendedSystems: {
        ...run.state.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'AUTO-1',
              kind: 'irrigation_controller',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 80,
            },
          ],
        },
      },
    } as FarmState;
    const nav = computeNav(enhanced);
    expect(nav.sensors).toBeGreaterThan(0);
    expect(nav.waterRights).toBeGreaterThan(0);
    expect(nav.automationAssets).toBeGreaterThan(0);
    expect(nav.total).toBeGreaterThan(base.total);
    expect(navAssetTotalCents(nav)).toBeGreaterThan(navAssetTotalCents(base));
    expect(() => assertNavBreakdownReconciles(nav)).not.toThrow();
    const forced = forcedLiquidationBreakdown(enhanced);
    expect(forced.sensors).toBeLessThan(nav.sensors!);
    expect(() => assertNavBreakdownReconciles(forced)).not.toThrow();
  });

  test('tenant rent counts as an outstanding obligation and insolvency is reported', async () => {
    const run = await createRun({ seed: 'wave-f-settlement' });
    const leased: FarmState = {
      ...run.state,
      leases: {
        agreements: [
          ...(run.state.leases?.agreements ?? []),
          createLeaseAgreement({
            leaseId: 'LEASE-NAV',
            acres: 40,
            annualRentCentsPerAcre: 20_000,
          }),
        ],
      },
    };
    expect(computeNav(leased).obligations).toBeGreaterThan(
      computeNav(run.state).obligations,
    );
    const payout = terminalSettlementPayout(run.state, undefined, 365);
    expect(payout.insolvency).toBeDefined();
    expect(payout.insolvency.liquidationOrder.length).toBeGreaterThan(0);
    expect(payout.payoutCents).toBeGreaterThanOrEqual(0);
  });
});

describe('insurance and option lifecycle wiring', () => {
  test('coverage void withholds indemnity and harvest price is the basis', async () => {
    const run = await createRun({ seed: 'wave-f-insurance' });
    const clock = { ...run.state.clock, day: 365, phase: 'night' as const };
    const policy = {
      policyId: 'POL-WAVE-F',
      cropId: 'corn',
      coverageLevel: 0.75,
      unitStructure: 'farm',
      fields: ['F-001'],
      insuredAcres: 40,
      aph: 200,
      projectedPriceCents: 400,
      harvestPriceCentsPerBu: 900,
      premiumCents: 50_000,
      subsidyPct: 0.6,
      salesClosingDay: 15,
      acreageReportDay: 137,
      premiumDueDay: 200,
      claimYearIndex: 0,
      claimLossDay: 200,
      claimReportedDay: 202,
      claimNoticeMet: true,
      claimDocumentsComplete: true,
      adjusterHoldUntilDay: 210,
    };
    const ctx = {
      clock,
      seed: 'wave-f-insurance',
      inspectionProbability: 0,
    };
    const state: FarmState = {
      ...run.state,
      clock,
      insurance: { policies: [policy] },
      programsState: { applications: [], funds: {} },
      harvestLog: [
        {
          cropId: 'corn',
          yearIndex: clock.yearIndex,
          day: 300,
          bushels: 1000,
          acres: 40,
        },
      ],
    } as FarmState;
    const voided = insuranceSettlementNight(state, ctx);
    expect(
      voided.notices.some(
        (notice) => notice.code === 'INSURANCE_COVERAGE_VOID',
      ),
    ).toBe(true);
    expect(voided.insurance?.policies[0]?.settledCents).toBe(0);

    const compliant = insuranceSettlementNight(
      {
        ...state,
        programsState: {
          applications: [
            'filed:acreage_report:100',
            'filed:insurance_sales_closing:10',
          ],
          funds: {},
        },
      },
      ctx,
    );
    expect(compliant.insurance?.policies[0]?.settledCents).toBeGreaterThan(0);
  });

  test('open short options receive a posted margin call', async () => {
    const run = await createRun({ seed: 'wave-f-margin' });
    const clock = { ...run.state.clock, phase: 'night' as const };
    const state: FarmState = {
      ...run.state,
      clock,
      options: {
        positions: [
          {
            id: 'OPT-SHORT-1',
            contractId: 'corn',
            underlyingCropId: 'corn',
            kind: 'put',
            side: 'short',
            status: 'open',
            unit: 'bu',
            strikeCentsPerUnit: 400,
            premiumCentsPerUnit: 20,
            quantity: 100,
            marginCents: 0,
            openedYearIndex: 0,
            openedDay: 1,
            expiresYearIndex: 5,
            expiresDay: 300,
          },
        ],
      },
    };
    const result = advanceFinancialLifecycles(state, clock);
    expect(result.marginCallIds).toContain('OPT-SHORT-1');
    expect(result.state.finance.cashCents).toBeLessThan(
      state.finance.cashCents,
    );
    expect(
      result.state.options?.positions?.[0]?.marginCents ?? 0,
    ).toBeGreaterThan(0);
  });
});

describe('auction result codes', () => {
  test('a below-reserve bid returns a registered auction rejection code', async () => {
    const run = await createRun({ seed: 'wave-f-auction' });
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: 120 },
    };
    const result = invoke(
      landAuctionsToolEntries,
      state,
      'bid_on_land_auction',
      { auctionId: 'auction_crp_ready_sale', bidCents: 100 },
      run.catalog,
    );
    expect(result.code).toBe('AUCTION_BELOW_RESERVE');
  });
});
