/** Apiary tools. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  calibratedVarroaTreatmentCentsPerHive,
  calibratedWinterRationKg,
} from '../../../src/farmbench/engine/calibrated-livestock.ts';
import {
  apiaryWithdrawalActive,
  lotHoldActive,
  residueTestRequired,
} from '../../../src/farmbench/engine/food-safety.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  manageBees,
  sellLivestockProduct,
} from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { foodSafetyResidueLabToolEntries } from '../../../src/farmbench/tools/registry/food-safety-residue-lab.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-runner#Runner unit tests#apiary tools]]
describe('apiary tools', () => {
  test('harvests extracted honey in Evening and sells it at catalog price', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    expect(established.code).toBe('OK');
    const state = {
      ...established.state,
      clock: { ...established.state.clock, phase: 'evening' as const },
      apiary: established.state.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 1.5 },
      })),
    };

    const harvested = manageBees(state, { action: 'harvest' }, { catalog });
    expect(harvested.code).toBe('OK');
    expect(harvested.state.inventory.at(-1)).toMatchObject({
      productId: 'honey_extracted',
      quantity: 3,
      unit: 'lb',
      valueCents: 1_500,
    });
    expect(harvested.state.apiary[0]?.colony.honeyKg).toBeLessThan(1.5);

    const sold = sellLivestockProduct(
      harvested.state,
      { product: 'honey_extracted', qty: 3 },
      { catalog },
    );
    expect(sold.code).toBe('OK');
    expect(sold.data).toMatchObject({
      productId: 'honey_extracted',
      quantitySold: 3,
      inventoryUnit: 'lb',
      priceCentsPerUnit: 500,
      revenueCents: 1_500,
    });
    expect(sold.state.inventory.at(-1)?.quantity).toBe(0);
    expect(
      sold.state.ledger.accounts.reduce(
        (total, account) => total + account.debitsCents,
        0,
      ),
    ).toBe(
      sold.state.ledger.accounts.reduce(
        (total, account) => total + account.creditsCents,
        0,
      ),
    );
  });

  test('rejects honey harvest outside Evening or without harvestable honey', () => {
    const initial = buildStartingState(catalog);
    const wrongPhase = manageBees(initial, { action: 'harvest' }, { catalog });
    expect(wrongPhase.code).toBe('VALIDATION_ERROR');
    expect(wrongPhase.data).toMatchObject({ requiredPhase: 'evening' });

    const evening = {
      ...initial,
      clock: { ...initial.clock, phase: 'evening' as const },
    };
    const empty = manageBees(evening, { action: 'harvest' }, { catalog });
    expect(empty.code).toBe('INSUFFICIENT_INVENTORY');
  });

  test('limits honey auction sales to the catalog nectar season at catalog price', () => {
    const initial = buildStartingState(catalog);
    const inventory = [
      {
        id: 'honey-lot',
        productId: 'honey_extracted',
        quantity: 3,
        unit: 'lb',
        valueCents: 1_500,
        origin: { herdId: 'H-001', day: 1, yearIndex: 0 },
      },
    ];
    const inSeason = {
      ...initial,
      clock: { ...initial.clock, day: 60 },
      inventory,
    };
    const auction = sellLivestockProduct(
      inSeason,
      { product: 'honey_extracted', qty: 3, channel: 'auction' },
      { catalog },
    );
    expect(auction.code).toBe('OK');
    expect(auction.data).toMatchObject({
      channel: 'auction',
      priceCentsPerUnit: 500,
      revenueCents: 1_500,
    });

    const outOfSeason = sellLivestockProduct(
      { ...inSeason, clock: { ...inSeason.clock, day: 59 } },
      { product: 'honey_extracted', qty: 3, channel: 'auction' },
      { catalog },
    );
    expect(outOfSeason.code).toBe('VALIDATION_ERROR');
    expect(outOfSeason.state.inventory[0]?.quantity).toBe(3);

    const directSpot = sellLivestockProduct(
      { ...inSeason, clock: { ...inSeason.clock, day: 59 } },
      { product: 'honey_extracted', qty: 3, channel: 'spot' },
      { catalog },
    );
    expect(directSpot.code).toBe('OK');
  });

  test('transfers syrup inventory to a colony with balanced asset postings', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    const state = {
      ...established.state,
      inventory: [
        {
          id: 'syrup-lot',
          productId: 'sugar-syrup',
          quantity: 20,
          unit: 'kg',
          valueCents: 2_400,
        },
      ],
    };
    const fed = manageBees(
      state,
      {
        action: 'feed',
        colonyId: 'B-001',
        inventoryLotId: 'syrup-lot',
        quantityKg: 15,
      },
      { catalog },
    );
    expect(fed.code).toBe('OK');
    expect(fed.state.inventory[0]).toMatchObject({
      quantity: 5,
      valueCents: 600,
    });
    expect(fed.state.apiary[0]).toMatchObject({
      syrupReserveKg: 15,
      syrupReserveValueCents: 1_800,
      valueCents: 21_800,
    });
    // Feed ETA readout: reserve over the calibrated daily ration.
    const nectarDays = 240 - 60 + 1;
    const dailyRationKg =
      (calibratedWinterRationKg() / ((365 - nectarDays) * 4)) * 4;
    expect(fed.data).toMatchObject({
      feedEtaTicks: Math.floor(15 / dailyRationKg),
      beeFeedTicksRemaining: Math.floor(15 / dailyRationKg),
    });
    expect(
      fed.state.ledger.accounts.reduce(
        (total, account) => total + account.debitsCents,
        0,
      ),
    ).toBe(
      fed.state.ledger.accounts.reduce(
        (total, account) => total + account.creditsCents,
        0,
      ),
    );
  });

  test('clears a full-supers harvest so a non-forced treatment is reachable', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    const state = {
      ...established.state,
      clock: { ...established.state.clock, phase: 'evening' as const },
      inventory: [
        {
          id: 'mite-dose',
          productId: 'mite-treatment',
          quantity: 1,
          unit: 'colony-treatment',
          valueCents: 800,
        },
      ],
      apiary: established.state.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 3.15 },
      })),
    };
    const harvested = manageBees(state, { action: 'harvest' }, { catalog });
    expect(harvested.code).toBe('OK');
    expect(harvested.state.apiary[0]?.colony.honeyKg).toBe(0);

    const treated = manageBees(
      harvested.state,
      {
        action: 'treat',
        colonyId: 'B-001',
        inventoryLotId: 'mite-dose',
      },
      { catalog },
    );
    expect(treated.code).toBe('OK');
    expect(treated.data).toMatchObject({ chemicalResidueViolation: false });
  });

  test('forced treatment on an empty hive does not dock buyer standing', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    const state = {
      ...established.state,
      inventory: [
        {
          id: 'mite-dose',
          productId: 'mite-treatment',
          quantity: 1,
          unit: 'colony-treatment',
          valueCents: 800,
        },
      ],
      apiary: established.state.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 0 },
      })),
    };
    const treated = manageBees(
      state,
      {
        action: 'treat',
        colonyId: 'B-001',
        inventoryLotId: 'mite-dose',
        force: true,
      },
      { catalog },
    );
    expect(treated.code).toBe('OK');
    expect(treated.data).toMatchObject({
      condemnedHoneyKg: 0,
      standingHit: 0,
      chemicalResidueViolation: false,
    });
    expect(treated.state.apiary[0]?.forcedTreatmentPenalty).toBeUndefined();
  });

  test('treats mites from inventory and records forced honey residue', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    const state = {
      ...established.state,
      inventory: [
        {
          id: 'mite-dose',
          productId: 'mite-treatment',
          quantity: 1,
          unit: 'colony-treatment',
          valueCents: 800,
        },
      ],
      apiary: established.state.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 2 },
      })),
    };
    const blocked = manageBees(
      state,
      {
        action: 'treat',
        colonyId: 'B-001',
        inventoryLotId: 'mite-dose',
      },
      { catalog },
    );
    expect(blocked.code).toBe('LABEL_VIOLATION');
    expect(blocked.state).toBe(state);

    const treated = manageBees(
      state,
      {
        action: 'treat',
        colonyId: 'B-001',
        inventoryLotId: 'mite-dose',
        force: true,
      },
      { catalog },
    );
    expect(treated.code).toBe('OK');
    expect(treated.data).toMatchObject({
      treatmentCostCents: 800,
      calibratedTreatmentCostCents: calibratedVarroaTreatmentCentsPerHive(),
      calibratedEfficacyPct: Math.round(
        catalog.apiary.colony.mite_immediate_efficacy * 100,
      ),
      treatmentDays: 42,
      withdrawalDays: 56,
      discardedHoneyKg: 2,
      chemicalResidueViolation: true,
      // Forced treatment condemns the standing honey: balanced loss entry
      // plus the 5-point honey-buyer standing hit.
      condemnedHoneyKg: 2,
      standingHit: 5,
    });
    expect(treated.data).toMatchObject({
      condemnedValueCents: Math.round(2 * 2.2046226218487757 * 500),
    });
    const standing = (treated.data as { buyerStanding: unknown }).buyerStanding;
    expect(standing).toMatchObject({ score: 49, band: 'watch' });
    // Balanced condemnation posting: losses debit equals inventory credit.
    const losses = treated.state.ledger.accounts.find(
      (account) => account.accountId === 'losses',
    );
    expect(losses?.debitsCents).toBe(Math.round(2 * 2.2046226218487757 * 500));
    const totalDebits = treated.state.ledger.accounts.reduce(
      (total, account) => total + account.debitsCents,
      0,
    );
    const totalCredits = treated.state.ledger.accounts.reduce(
      (total, account) => total + account.creditsCents,
      0,
    );
    expect(totalDebits).toBe(totalCredits);
    expect(treated.state.apiary[0]).toMatchObject({
      colony: { honeyKg: 0, chemicalResidueViolation: true },
      miteTreatment: {
        startedAtTick: initial.clock.ticks,
        startingMiteLevel: 0.1,
        accumulatedMiteGrowth: 0,
        immediateKnockdownApplied: true,
      },
      honeyWithdrawalUntilTick: initial.clock.ticks + 56 * 4,
      forcedTreatmentPenalty: 5,
      calibratedTreatmentEfficacyPct: Math.round(
        catalog.apiary.colony.mite_immediate_efficacy * 100,
      ),
    });
    expect(
      apiaryWithdrawalActive(treated.state.apiary, initial.clock.ticks),
    ).toBe(true);
    expect(
      (
        treated.state.apiarySeams?.find((seam) => seam.colonyId === 'B-001') as
          | { forcedTreatmentPenalty?: number }
          | undefined
      )?.forcedTreatmentPenalty,
    ).toBe(5);
    expect(treated.state.inventory[0]).toMatchObject({
      quantity: 0,
      valueCents: 0,
    });
    expect(
      treated.state.ledger.accounts.find(
        (account) => account.accountId === 'chemical',
      )?.debitsCents,
    ).toBe(800);
  });

  test('holds honey sales through a forced-treatment withdrawal then releases them', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    const state = {
      ...established.state,
      inventory: [
        {
          id: 'mite-dose',
          productId: 'mite-treatment',
          quantity: 1,
          unit: 'colony-treatment',
          valueCents: 800,
        },
      ],
      apiary: established.state.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 2 },
      })),
    };
    const treated = manageBees(
      state,
      {
        action: 'treat',
        colonyId: 'B-001',
        inventoryLotId: 'mite-dose',
        force: true,
      },
      { catalog },
    );
    expect(treated.code).toBe('OK');
    const holdUntil = treated.state.apiary[0]?.honeyWithdrawalUntilTick;
    expect(holdUntil).toBe(initial.clock.ticks + 56 * 4);
    const held = {
      ...treated.state,
      inventory: [
        ...treated.state.inventory,
        {
          id: 'honey-lot',
          productId: 'honey_extracted',
          quantity: 3,
          unit: 'lb',
          valueCents: 1_500,
          origin: { herdId: 'H-001', day: 1, yearIndex: 0 },
        },
      ],
    };
    const blocked = sellLivestockProduct(
      held,
      { product: 'honey_extracted', qty: 3 },
      { catalog },
    );
    expect(blocked.code).toBe('HONEY_RESIDUE_VIOLATION');
    expect(
      blocked.state.inventory.find((lot) => lot.id === 'honey-lot')?.quantity,
    ).toBe(3);
    const clearingTool = foodSafetyResidueLabToolEntries.find(
      (entry) => entry.tool.name === 'clear_honey_residue',
    );
    if (clearingTool === undefined)
      throw new Error('missing clear_honey_residue');
    const cleared = clearingTool.tool.invoke(
      held,
      { colonyId: 'B-001', verified: true },
      { catalog },
    );
    expect(cleared.code).toBe('OK');
    const released = sellLivestockProduct(
      {
        ...cleared.state,
        clock: { ...held.clock, ticks: (holdUntil ?? 0) + 1 },
      },
      { product: 'honey_extracted', qty: 3 },
      { catalog },
    );
    expect(released.code).toBe('OK');
    expect(released.data).toMatchObject({
      productId: 'honey_extracted',
      quantitySold: 3,
    });
  });

  test('blocks honey harvest until the colony withdrawal timer expires', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    const state = {
      ...established.state,
      clock: {
        ...established.state.clock,
        phase: 'evening' as const,
        ticks: 10,
      },
      apiary: established.state.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 1.5 },
        honeyWithdrawalUntilTick: 11,
      })),
    };
    const blocked = manageBees(state, { action: 'harvest' }, { catalog });
    expect(blocked.code).toBe('LABEL_VIOLATION');
    expect(blocked.data).toMatchObject({
      colonyIds: ['B-001'],
      withdrawalDaysRemaining: 1,
    });

    const eligible = manageBees(
      { ...state, clock: { ...state.clock, ticks: 11 } },
      { action: 'harvest' },
      { catalog },
    );
    expect(eligible.code).toBe('OK');
  });

  test('requeens an active queenless colony from inventory', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    const state = {
      ...established.state,
      clock: { ...established.state.clock, ticks: 400 },
      inventory: [
        {
          id: 'queen-lot',
          productId: 'requeening',
          quantity: 1,
          unit: 'colony',
          valueCents: 4_500,
        },
      ],
      apiary: established.state.apiary.map((entry) => ({
        ...entry,
        queenStatus: 'queenless' as const,
      })),
    };
    const notQueenless = manageBees(
      {
        ...state,
        apiary: state.apiary.map((entry) => ({
          ...entry,
          queenStatus: 'queenright' as const,
        })),
      },
      {
        action: 'requeen',
        colonyId: 'B-001',
        inventoryLotId: 'queen-lot',
      },
      { catalog },
    );
    expect(notQueenless.code).toBe('COLONY_NOT_QUEENLESS');

    const requeened = manageBees(
      state,
      {
        action: 'requeen',
        colonyId: 'B-001',
        inventoryLotId: 'queen-lot',
      },
      { catalog },
    );
    expect(requeened.code).toBe('OK');
    expect(requeened.data).toMatchObject({
      requeeningCostCents: 4_500,
      recoveryDays: 25,
      queenStatus: 'recovering',
      requeenUntilTick: 500,
    });
    expect(requeened.state.apiary[0]).toMatchObject({
      queenStatus: 'recovering',
      requeenUntilTick: 500,
      queenPopulationRecoveryCap: 20_000,
    });
    expect(requeened.state.inventory[0]).toMatchObject({
      quantity: 0,
      valueCents: 0,
    });
    expect(
      requeened.state.ledger.accounts.find(
        (account) => account.accountId === 'veterinary',
      )?.debitsCents,
    ).toBe(4_500);
  });

  test('splits a strong colony and assigns the daughter to queenless care', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    const state = {
      ...established.state,
      clock: { ...established.state.clock, day: 120, ticks: 119 * 4 },
      inventory: [
        {
          id: 'split-lot',
          productId: 'colony-split',
          quantity: 1,
          unit: 'colony',
          valueCents: 6_000,
        },
      ],
      apiary: established.state.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 8 },
        valueCents: 21_800,
        syrupReserveKg: 10,
        syrupReserveValueCents: 1_800,
        winterFeedDeficitKg: 4,
      })),
    };
    const tooWeak = manageBees(
      {
        ...state,
        apiary: state.apiary.map((entry) => ({
          ...entry,
          colony: { ...entry.colony, population: 9_999 },
        })),
      },
      {
        action: 'split',
        colonyId: 'B-001',
        inventoryLotId: 'split-lot',
      },
      { catalog },
    );
    expect(tooWeak.code).toBe('SPLIT_NOT_READY');
    expect(tooWeak.state.inventory[0]?.quantity).toBe(1);

    const split = manageBees(
      state,
      {
        action: 'split',
        colonyId: 'B-001',
        inventoryLotId: 'split-lot',
      },
      { catalog },
    );
    expect(split.code).toBe('OK');
    expect(split.data).toMatchObject({
      parentColonyId: 'B-001',
      daughterColonyId: 'B-002',
      parentPopulation: 10_000,
      daughterPopulation: 10_000,
      daughterHoneyKg: 4,
      splitCostCents: 6_000,
      daughterQueenStatus: 'queenless',
      requiresQueen: true,
    });
    expect(split.state.apiary).toMatchObject([
      {
        queenStatus: 'queenright',
        colony: { population: 10_000, honeyKg: 4 },
        syrupReserveKg: 5,
        syrupReserveValueCents: 900,
        winterFeedDeficitKg: 2,
        valueCents: 10_900,
      },
      {
        queenStatus: 'queenless',
        colony: { id: 'B-002', population: 10_000, honeyKg: 4 },
        syrupReserveKg: 5,
        syrupReserveValueCents: 900,
        winterFeedDeficitKg: 2,
        valueCents: 10_900,
      },
    ]);
    expect(split.state.inventory[0]).toMatchObject({
      quantity: 0,
      valueCents: 0,
    });
    expect(
      split.state.ledger.accounts.find(
        (account) => account.accountId === 'veterinary',
      )?.debitsCents,
    ).toBe(6_000);
  });

  test('configures a colony site once and applies the near-bloom factor', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    const placed = manageBees(
      established.state,
      { action: 'place', colonyId: 'B-001', site: 'near_bloom' },
      { catalog },
    );
    expect(placed.code).toBe('OK');
    expect(placed.state.apiary[0]).toMatchObject({
      placement: 'near_bloom',
      placementFactor: 1.15,
      placementConfigured: true,
    });
    const repeat = manageBees(
      placed.state,
      { action: 'place', colonyId: 'B-001', site: 'yard' },
      { catalog },
    );
    expect(repeat.code).toBe('VALIDATION_ERROR');
    expect(repeat.state.apiary[0]?.placement).toBe('near_bloom');
  });

  test('grades honey from persisted smoke and storage state and stamps a lot hold', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    const evening = {
      ...established.state.clock,
      phase: 'evening' as const,
      ticks: 10,
    };
    const tainted = manageBees(
      {
        ...established.state,
        clock: evening,
        apiary: established.state.apiary.map((entry) => ({
          ...entry,
          colony: { ...entry.colony, honeyKg: 1.5 },
          smokeTaintPct: 30,
          honeyMoisturePct: 19,
          honeyFloralPurityPct: 85,
          storageTempC: 32,
          storageHumidityPct: 80,
          storageDays: 120,
          honeyWithdrawalUntilTick: 8,
        })),
      },
      { action: 'harvest' },
      { catalog },
    );
    expect(tainted.code).toBe('OK');
    expect(tainted.data).toMatchObject({
      honeyGrade: 'processing',
      lotHoldUntilTick: 8,
    });
    expect(residueTestRequired('honey_extracted')).toBe(true);
    const honeyLot =
      tainted.state.inventory.find(
        (lot) => lot.productId === 'honey_extracted',
      ) ?? {};
    expect(lotHoldActive(honeyLot, 7)).toBe(true);
    expect(lotHoldActive(honeyLot, 9)).toBe(false);
    const clean = manageBees(
      {
        ...established.state,
        clock: evening,
        apiary: established.state.apiary.map((entry) => ({
          ...entry,
          colony: { ...entry.colony, honeyKg: 1.5 },
          honeyMoisturePct: 17.5,
          honeyFloralPurityPct: 92,
          smokeTaintPct: 0,
          storageTempC: 15,
          storageHumidityPct: 55,
          storageDays: 0,
        })),
      },
      { action: 'harvest' },
      { catalog },
    );
    expect(clean.code).toBe('OK');
    expect(clean.data).toMatchObject({ honeyGrade: 'A' });
    expect((tainted.data as { valueCents: number }).valueCents).toBeLessThan(
      (clean.data as { valueCents: number }).valueCents,
    );
  });

  test('reports persisted storage grade without revaluing honey lots', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    const harvested = manageBees(
      {
        ...established.state,
        clock: { ...established.state.clock, phase: 'evening' as const },
        apiary: established.state.apiary.map((entry) => ({
          ...entry,
          colony: { ...entry.colony, honeyKg: 1.5 },
        })),
      },
      { action: 'harvest' },
      { catalog },
    );
    const before = harvested.state.inventory.find(
      (lot) => lot.productId === 'honey_extracted',
    );
    expect(before?.grade).toBe('A');
    const stored = manageBees(
      harvested.state,
      {
        action: 'storage',
        moisturePct: 21,
        tempC: 34,
        humidityPct: 80,
        days: 90,
      },
      { catalog },
    );
    expect(stored.code).toBe('OK');
    expect(stored.data).toMatchObject({
      storedGrade: 'A',
      keepable: true,
      ignoredArgs: ['moisturePct', 'tempC', 'humidityPct', 'days'],
    });
    const after = stored.state.inventory.find(
      (lot) => lot.productId === 'honey_extracted',
    );
    expect(after?.grade).toBe('A');
    expect(after?.valueCents).toBe(before?.valueCents);
    expect(stored.state.apiary[0]?.storedGrade).toBe('A');
  });

  test('forage report uses run weather and seam-linked crop bloom', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    const field = established.state.fields[0];
    if (field === undefined) throw new Error('no field');
    const flowering = {
      ...established.state,
      clock: { ...established.state.clock, day: 1 },
      fields: established.state.fields.map((candidate, index) =>
        index === 0
          ? {
              ...candidate,
              cropStand: {
                ...(candidate.cropStand ?? {}),
                cropId: 'pumpkin',
                stage: 'flowering',
                gddAccrued: 100,
                gddTarget: 100,
                baseTempC: 10,
              } as NonNullable<typeof candidate.cropStand>,
            }
          : candidate,
      ),
      apiarySeams: [{ colonyId: 'B-001', fieldId: field.id }],
    };
    const bloomed = manageBees(
      flowering,
      { action: 'forage' },
      { catalog, seed: 'apiary-seed' },
    );
    expect(bloomed.code).toBe('OK');
    expect(bloomed.data).toMatchObject({
      blooming: true,
      bloomFieldIds: [field.id],
      floraBasis: 'seam field bloom',
    });
    const vegetative = manageBees(
      {
        ...flowering,
        fields: flowering.fields.map((candidate, index) =>
          index === 0
            ? {
                ...candidate,
                cropStand: {
                  ...(candidate.cropStand ?? {}),
                  stage: 'vegetative',
                  gddAccrued: 10,
                } as NonNullable<typeof candidate.cropStand>,
              }
            : candidate,
        ),
      },
      { action: 'forage' },
      { catalog, seed: 'apiary-seed' },
    );
    expect(vegetative.data).toMatchObject({ blooming: false });
  });

  test('prices placement geography and clears a hazardous site kind on reposition', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    const placed = manageBees(
      established.state,
      {
        action: 'place',
        colonyId: 'B-001',
        site: 'near_bloom',
        distanceToBloomKm: 2,
      },
      { catalog },
    );
    expect(placed.code).toBe('OK');
    expect(placed.data).toMatchObject({
      geographyFactor: 1,
      placementFactor: 1.15,
      ignoredArgs: ['distanceToBloomKm'],
    });
    const hazardous = {
      ...placed.state,
      apiarySeams: [{ colonyId: 'B-001', siteKind: 'stock_route' as const }],
    };
    const moved = manageBees(
      hazardous,
      { action: 'reposition', colonyId: 'B-001', site: 'yard' },
      { catalog },
    );
    expect(moved.code).toBe('OK');
    expect(moved.data).toMatchObject({ siteKind: 'yard' });
    expect(
      moved.state.apiarySeams?.find((seam) => seam.colonyId === 'B-001')
        ?.siteKind,
    ).toBe('yard');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(manageBees).not.toBeAny();
expectTypeOf(sellLivestockProduct).not.toBeAny();
