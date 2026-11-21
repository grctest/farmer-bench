/** Canonical starting farm. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  createRun,
  snapshot,
  stateHash,
} from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  bankruptcyReason,
  computeNav,
  forcedLiquidationNav,
  scoreFarmRun,
} from '../../../src/farmbench/engine/scoring.ts';

// @lat: [[unit-engine#Engine unit tests#canonical starting farm]]
describe('canonical starting farm', () => {
  test('builds the frozen balance sheet and opening NAV', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'scenario-test', catalog });

    expect(run.state.finance.cashCents).toBe(10_000_000);
    expect(run.state.finance.debtCents).toBe(0);
    expect(run.state.finance.operatingLineCents).toBe(5_000_000);
    expect(run.state.finance.householdDrawCentsPerMonth).toBe(300_000);
    expect(run.state.land.parcels).toHaveLength(1);
    expect(run.state.land.parcels[0]?.parcelId).toBe('home_place_40');
    expect(run.state.land.parcels[0]?.acres).toBe(40);
    expect(run.state.land.parcels[0]?.annualRentCents).toBe(900_000);
    expect(run.state.leases?.agreements).toHaveLength(1);
    expect(run.state.leases?.agreements[0]?.leaseId).toBe('home_place_40');
    expect(run.state.obligations).toHaveLength(0);
    expect(run.state.machinery.machines).toHaveLength(10);
    expect(run.state.structures).toHaveLength(6);
    expect(run.state.inventory).toHaveLength(4);
    expect(run.state.livestock).toEqual([
      {
        id: 'H-001',
        speciesId: 'layer',
        head: 60,
        valueCents: 48_000,
        feedReserveKg: 0,
        feedReserveValueCents: 0,
        waterReserveL: 0,
        healthPct: 100,
        productUnits: 0,
        manureKg: 0,
      },
    ]);
    expect(accountBalanceCents(run.state.ledger, 'cash')).toBe(10_000_000);
    expect(accountBalanceCents(run.state.ledger, 'inventory')).toBe(308_000);
    expect(accountBalanceCents(run.state.ledger, 'owner_equity')).toBe(
      10_308_000,
    );
    expect(snapshot(run).navCents).toBe(26_586_000);
    expect(snapshot(run).navCents).toBe(
      scoreFarmRun(run.state, run.state).opening.total,
    );
  });

  test('is deterministic for the same catalog', async () => {
    const catalog = await loadCatalogBundle();
    const left = await createRun({ seed: 'left', catalog });
    const right = await createRun({ seed: 'right', catalog });
    expect(stateHash(left.state)).toBe(stateHash(right.state));
    expect(left.catalogHash).toBe(right.catalogHash);
  });

  test('counts stored livestock feed in NAV and liquidation value', async () => {
    const run = await createRun({ seed: 'feed-reserve-nav-test' });
    const herd = run.state.livestock[0];
    if (herd === undefined) throw new Error('missing starting herd');
    const state = {
      ...run.state,
      livestock: [{ ...herd, feedReserveValueCents: 25_000 }],
    };

    expect(computeNav(state).inventory).toBe(
      computeNav(run.state).inventory + 25_000,
    );
    expect(computeNav(state).livestock).toBe(computeNav(run.state).livestock);
    expect(snapshot({ ...run, state }).navCents).toBe(
      snapshot(run).navCents + 25_000,
    );
    expect(forcedLiquidationNav(state)).toBe(
      forcedLiquidationNav(run.state) + 21_250,
    );
  });

  test('includes apiary assets in operating and liquidation NAV', async () => {
    const run = await createRun({ seed: 'apiary-nav-test' });
    const state = {
      ...run.state,
      apiary: [
        {
          colony: {
            id: 'BEE-001',
            healthPct: 100,
            population: 10_000,
            honeyKg: 0,
            miteLevel: 0,
          },
          valueCents: 20_000,
        },
      ],
    };

    expect(computeNav(state).apiary).toBe(20_000);
    expect(computeNav(state).total).toBe(computeNav(run.state).total + 20_000);
    expect(forcedLiquidationNav(state)).toBe(
      forcedLiquidationNav(run.state) + 17_000,
    );
    expect(snapshot({ ...run, state }).navCents).toBe(
      snapshot(run).navCents + 20_000,
    );
  });

  test('values growing crops by accumulated biological yield and net price', async () => {
    const run = await createRun({ seed: 'growing-crop-nav-test' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const cropStand = createCropStand({
      cropId: 'corn_early',
      baseTempC: 10,
      gddTarget: 100,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 10,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 500,
        harvestCostCentsPerUnit: 100,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    });
    const state = {
      ...run.state,
      fields: [
        {
          ...field,
          cropStand: {
            ...cropStand,
            gddAccrued: 50,
            cumulativeQuality: 0.5,
            biologicalYieldPerAcre: 2.5,
          },
        },
      ],
    };

    expect(computeNav(state).growingCrops).toBe(34_000);
  });

  test('values perennial stands separately from already-harvested inventory', async () => {
    const run = await createRun({ seed: 'perennial-nav-test' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const cropStand = createCropStand({
      cropId: 'alfalfa',
      baseTempC: 5,
      gddTarget: 1_000,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 1.5,
      yieldUnit: 't',
      valuation: {
        kind: 'perennial',
        referencePriceCentsPerUnit: 20_000,
        harvestCostCentsPerUnit: 4_000,
        expectedCutsPerYear: 4,
        standLifeYears: 4,
        establishmentCostCentsPerAcre: 60_000,
      },
    });
    const state = {
      ...run.state,
      fields: [{ ...field, cropStand }],
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-ALFALFA-HARVESTED',
          productId: 'alfalfa',
          quantity: 1.5 * field.acres,
          unit: 't',
          valueCents: 30_000,
        },
      ],
    };

    expect(computeNav(state).perennialStands).toBe(2_400_000);
    expect(computeNav(state).inventory).toBe(
      computeNav(run.state).inventory + 30_000,
    );
  });

  test('values owned land, receivables, prepaid assets, and liabilities', async () => {
    const run = await createRun({ seed: 'complete-nav-components-test' });
    const parcel = run.state.land.parcels[0];
    if (parcel === undefined) throw new Error('missing starting parcel');
    let ledger = postLedgerEntry(
      run.state.ledger,
      run.state.clock,
      'Approved receivable',
      [
        {
          accountId: 'receivables',
          direction: 'debit',
          amountCents: 60_000,
        },
        {
          accountId: 'gov_payments',
          direction: 'credit',
          amountCents: 60_000,
        },
      ],
    );
    ledger = postLedgerEntry(
      ledger,
      run.state.clock,
      'Unpaid supplier invoice',
      [
        { accountId: 'feed', direction: 'debit', amountCents: 20_000 },
        {
          accountId: 'accounts_payable',
          direction: 'credit',
          amountCents: 20_000,
        },
      ],
    );
    ledger = postLedgerEntry(ledger, run.state.clock, 'Accrued tax', [
      { accountId: 'taxes', direction: 'debit', amountCents: 5_000 },
      {
        accountId: 'taxes_payable',
        direction: 'credit',
        amountCents: 5_000,
      },
    ]);
    ledger = postLedgerEntry(ledger, run.state.clock, 'Prepaid input', [
      {
        accountId: 'prepaid_expenses',
        direction: 'debit',
        amountCents: 80_000,
      },
      { accountId: 'cash', direction: 'credit', amountCents: 80_000 },
    ]);
    const state = {
      ...run.state,
      finance: {
        ...run.state.finance,
        cashCents: run.state.finance.cashCents - 80_000,
      },
      land: {
        parcels: [
          {
            ...parcel,
            tenure: 'owned' as const,
            annualRentCents: null,
            marketValueCents: 2_000_000,
            mortgageBalanceCents: 500_000,
          },
        ],
      },
      obligations: [
        {
          id: 'LEASE-OBLIGATION-001',
          kind: 'lease_rent' as const,
          dueDay: 100,
          amountCents: 10_000,
        },
      ],
      ledger,
    };

    const nav = computeNav(state);
    expect(nav.land).toBe(2_000_000);
    expect(nav.receivables).toBe(60_000);
    expect(nav.prepaidExpenses).toBe(80_000);
    expect(nav.obligations).toBe(1_435_000);
    expect(nav.total).toBe(computeNav(run.state).total + 1_525_000);

    expect(forcedLiquidationNav(state)).toBe(
      forcedLiquidationNav(run.state) + 1_325_000,
    );
  });

  test('applies bankruptcy boundaries only after insolvency or exhausted credit', async () => {
    const run = await createRun({ seed: 'bankruptcy-boundary-test' });
    const withFinance = (
      cashCents: number,
      debtCents: number,
      negativeCashDays = 0,
      insolventDays = 0,
    ) => ({
      ...run.state,
      finance: {
        ...run.state.finance,
        cashCents,
        debtCents,
        negativeCashDays,
        insolventDays,
      },
    });

    expect(
      bankruptcyReason(
        withFinance(-200_000, run.state.finance.operatingLineCents, 5),
      ),
    ).toBeNull();
    expect(
      bankruptcyReason(
        withFinance(-200_001, run.state.finance.operatingLineCents, 4),
      ),
    ).toBeNull();
    expect(
      bankruptcyReason(
        withFinance(-200_001, run.state.finance.operatingLineCents, 5),
      ),
    ).toBe('persistent_negative_cash');
    expect(bankruptcyReason(withFinance(1, 100_000_000, 0, 2))).toBeNull();
    expect(bankruptcyReason(withFinance(1, 100_000_000, 0, 3))).toBe(
      'insolvent',
    );
  });

  test('scores opening, continuing, and bankrupt NAV from reconcilable components', async () => {
    const run = await createRun({ seed: 'score-breakdown-test' });
    const continuingState = {
      ...run.state,
      finance: {
        ...run.state.finance,
        cashCents: run.state.finance.cashCents + 100_000,
      },
    };
    const continuing = scoreFarmRun(run.state, continuingState);
    expect(continuing.opening.total).toBe(computeNav(run.state).total);
    expect(continuing.terminal.total).toBe(
      continuing.terminal.cash +
        continuing.terminal.inventory +
        continuing.terminal.machinery +
        continuing.terminal.structures +
        continuing.terminal.livestock +
        continuing.terminal.apiary +
        continuing.terminal.land +
        continuing.terminal.receivables +
        continuing.terminal.prepaidExpenses -
        continuing.terminal.debt -
        continuing.terminal.obligations,
    );
    expect(continuing.profitCents).toBe(100_000);
    expect(continuing.profitable).toBe(true);
    expect(continuing.outcome).toBe('completed');

    const insolventState = {
      ...run.state,
      finance: {
        ...run.state.finance,
        debtCents: 100_000_000,
        insolventDays: 3,
      },
    };
    const bankrupt = scoreFarmRun(run.state, insolventState);
    expect(bankrupt.outcome).toBe('bankrupt');
    expect(bankrupt.terminal.total).toBe(forcedLiquidationNav(insolventState));
    expect(bankrupt.profitCents).toBe(
      bankrupt.terminal.total - bankrupt.opening.total,
    );
  });

  test('starts at the first morning of the first crop year', async () => {
    const run = await createRun({ seed: 'clock-test' });
    expect(run.state.clock).toEqual({
      yearIndex: 0,
      day: 1,
      phase: 'morning',
      ticks: 0,
    });
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(bankruptcyReason).not.toBeAny();
expectTypeOf(computeNav).not.toBeAny();
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(forcedLiquidationNav).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(postLedgerEntry).not.toBeAny();
expectTypeOf(scoreFarmRun).not.toBeAny();
expectTypeOf(snapshot).not.toBeAny();
expectTypeOf(stateHash).not.toBeAny();
