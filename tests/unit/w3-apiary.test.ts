/** W3 regressions for apiary water, oversupply, standing, IP evidence and value-added lineage. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  colonyWaterObservation,
  consumeColonyWater,
  createApiarySystem,
  withDerivedApiaryStanding,
} from '../../src/farmbench/engine/bees.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  cleanoutComplete,
  cleanoutEvidenceStatus,
  derivedApiaryBuyerStanding,
  honeyOversupplyDiscountForSale,
  specialtyIdentityGates,
  withHoneyOversupplyOnLot,
} from '../../src/farmbench/engine/specialty-contracts.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  finishedGoodSaleGate,
  processValueAddedBatch,
} from '../../src/farmbench/engine/value-added-processing.ts';
import {
  specialtyContractDeadlines,
  specialtyMarketToolEntries,
} from '../../src/farmbench/tools/registry/markets-specialty.ts';

const catalog = await loadCatalogBundle();

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function tool(name: string) {
  const entry = specialtyMarketToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.tool;
}

function withColonies(state: FarmState): FarmState {
  return {
    ...state,
    apiary: [
      {
        colony: {
          id: 'W3-WATER',
          healthPct: 80,
          population: 20_000,
          honeyKg: 0,
          miteLevel: 0.05,
          waterL: 0,
        },
        valueCents: 25_000,
        syrupReserveKg: 0,
      },
      {
        colony: {
          id: 'W3-FULL',
          healthPct: 80,
          population: 20_000,
          honeyKg: 0,
          miteLevel: 0.05,
          waterL: 20,
        },
        valueCents: 25_000,
        syrupReserveKg: 0,
      },
    ],
  };
}

describe('W3 apiary water reserve (HF-7)', () => {
  test('an empty reserve applies health/nectar stress; a full reserve does not', () => {
    const dry = consumeColonyWater({
      id: 'dry',
      healthPct: 80,
      population: 20_000,
      honeyKg: 0,
      miteLevel: 0,
      waterL: 0,
    });
    const wet = consumeColonyWater({
      id: 'wet',
      healthPct: 80,
      population: 20_000,
      honeyKg: 0,
      miteLevel: 0,
      waterL: 20,
    });
    expect(dry.stressed).toBe(true);
    expect(dry.healthLoss).toBeGreaterThan(0);
    expect(dry.nectarFactor).toBeLessThan(1);
    expect(dry.waterL).toBe(0);
    expect(wet.stressed).toBe(false);
    expect(wet.healthLoss).toBe(0);
    expect(wet.waterL).toBe(19);
    expect(
      colonyWaterObservation({
        id: 'dry',
        healthPct: 80,
        population: 1,
        honeyKg: 0,
        miteLevel: 0,
        waterL: 0,
      }).waterStressed,
    ).toBe(true);
  });

  test('the daily system debits water, health and honey together', () => {
    const before = withColonies(baseState());
    const after = createApiarySystem(catalog.apiary).run(before, {
      completedClock: { yearIndex: 0, day: 100, phase: 'night', ticks: 400 },
      seed: 'w3-apiary-water',
    });
    const dry = after.apiary.find((entry) => entry.colony.id === 'W3-WATER');
    const wet = after.apiary.find((entry) => entry.colony.id === 'W3-FULL');
    expect(dry).toBeDefined();
    expect(wet).toBeDefined();
    if (dry === undefined || wet === undefined) return;
    expect(dry.colony.waterL).toBe(0);
    expect(wet.colony.waterL).toBe(19);
    expect(dry.colony.healthPct).toBeLessThan(wet.colony.healthPct);
    expect(dry.colony.honeyKg).toBeLessThan(wet.colony.honeyKg);
  });
});

describe('W3 honey oversupply and standing (HF-9/HF-10)', () => {
  test('oversupply discount is persisted on the lot and applied to partial sales', () => {
    const lot = {
      id: 'HNY-W3',
      productId: 'honey_extracted',
      quantity: 100,
      unit: 'lb',
      valueCents: 50_000,
    };
    const discounted = withHoneyOversupplyOnLot(lot, {
      discountCents: 2_500,
      discountedLb: 10,
      storageCostCents: 300,
    });
    expect(discounted.honeyOversupplyDiscountCents).toBe(2_500);
    expect(discounted.valueCents).toBe(49_700);
    expect(honeyOversupplyDiscountForSale(discounted, 50)).toBe(1_250);
    expect(honeyOversupplyDiscountForSale(discounted, 100)).toBe(2_500);
  });

  test('buyer standing counters come from settled contracts, not caller overrides', () => {
    const state = withColonies(baseState());
    const forged = {
      ...state,
      apiary: state.apiary.map((entry) => ({
        ...entry,
        buyerStanding: {
          score: 100,
          band: 'preferred' as const,
          deliveredContracts: 999,
          missedContracts: 0,
          residueViolations: 0,
          yearsTrading: 99,
        },
      })),
    };
    const derived = derivedApiaryBuyerStanding(forged);
    expect(derived.deliveredContracts).toBe(0);
    expect(derived.yearsTrading).toBe(1);
    const normalised = withDerivedApiaryStanding(forged);
    expect(normalised.apiary[0]?.buyerStanding?.deliveredContracts).toBe(0);
    expect(normalised.apiary[0]?.buyerStanding?.band).toBe(derived.band);
  });
});

describe('W3 specialty identity evidence (N-01/N-02)', () => {
  test('record_isolation writes the field seam and absence fails closed', () => {
    const state = baseState();
    const fieldId = state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('no field');
    const recorded = tool('record_isolation').invoke(state, {
      fieldId,
      distanceM: 75,
      neighbouringCrop: 'trait-corn',
    });
    expect(recorded.code).toBe('OK');
    expect(
      recorded.state.fields.find((field) => field.id === fieldId)
        ?.specialtyIdentity?.isolationDistanceM,
    ).toBe(75);
    const gated = specialtyIdentityGates('ip_corn', {
      isolationDistanceM: 75,
      isolationRequiredM: 50,
    });
    expect(gated.isolation).toBe(true);
    expect(specialtyIdentityGates('ip_corn', {}).isolation).toBe(false);
  });

  test('a 0/0 cleanout log is an explicit no_evidence failure', () => {
    expect(cleanoutEvidenceStatus(0, 0)).toBe('no_evidence');
    expect(cleanoutComplete(0, 0)).toBe(false);
    const gates = specialtyIdentityGates('ip_corn', {
      cleanoutHoursLogged: 0,
      cleanoutHoursRequired: 0,
    });
    expect(gates.cleanoutEvidence).toBe('no_evidence');
    expect(gates.cleanout).toBe(false);
  });
});

describe('W3 specialty deadlines and processed lineage (N-03/F-05/F-10)', () => {
  test('signing books a quantified delivery day and a deadline', () => {
    const state = baseState();
    const signed = tool('sign_specialty_contract').invoke(state, {
      programmeId: 'ip_corn',
      deliveryDay: 200,
    });
    expect(signed.code).toBe('OK');
    const contract = (signed.state.extendedSystems?.signedSpecialtyContracts
      ?.contracts ?? [])[0];
    expect(contract?.deliveryDay).toBe(200);
    expect(contract?.deliveryYearIndex).toBe(state.clock.yearIndex);
    expect(contract?.tolerancePct).toBeGreaterThan(0);
    const deadlines = specialtyContractDeadlines(signed.state);
    expect(deadlines.some((deadline) => deadline.dueDay === 200)).toBe(true);
  });

  test('a processed batch carries its source lot and withdrawal evidence', () => {
    const state = baseState();
    const withLine: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'W3-MILK',
          productId: 'milk',
          quantity: 100,
          unit: 'kg',
          valueCents: 100_000,
        },
      ],
      extendedSystems: {
        ...state.extendedSystems,
        valueAdded: {
          lines: [
            {
              id: 'W3-LINE',
              kind: 'cheese',
              installedYearIndex: 0,
              installedDay: 1,
            },
          ],
          batches: [],
        },
      },
    };
    const processed = processValueAddedBatch(
      withLine,
      'W3-LINE',
      'W3-MILK',
      state.clock,
    );
    expect(processed.ok).toBe(true);
    if (!processed.ok) return;
    const batch = processed.state.extendedSystems?.valueAdded?.batches[0];
    expect(batch?.sourceLotId).toBe('W3-MILK');
    expect(batch?.withdrawalCheckedTick).toBe(state.clock.ticks);
    const outputId = batch?.outputLotId ?? '';
    const outputLot = processed.state.inventory.find(
      (lot) => lot.id === outputId,
    );
    expect(outputLot).toBeDefined();
    if (outputLot === undefined) return;
    expect(
      finishedGoodSaleGate(processed.state, outputLot, state.clock),
    ).toBeNull();
    const orphaned: FarmState = {
      ...processed.state,
      extendedSystems: {
        ...processed.state.extendedSystems,
        valueAdded: {
          ...processed.state.extendedSystems?.valueAdded,
          lines: processed.state.extendedSystems?.valueAdded?.lines ?? [],
          batches: [],
        },
      },
    };
    expect(finishedGoodSaleGate(orphaned, outputLot, state.clock)).toBe(
      'TRACEABILITY_INCOMPLETE',
    );
  });

  test('a specialty claim without a signed programme or identity is rejected', () => {
    const state = baseState();
    const result = tool('settle_specialty_contract').invoke(state, {
      lotId: state.inventory[0]?.id ?? 'missing',
      quantity: 1,
      contractKind: 'ip_corn',
    });
    expect(result.code).toBe('SPECIALTY_PROGRAMME_REQUIRED');
  });
});
