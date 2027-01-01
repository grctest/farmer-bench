import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  coverTerminationReady,
  grazeCoverCrop,
  INTERCROP_PROFILES,
  MIN_COVER_FORAGE_KG_HA,
  plantIntercrop,
  RUMINANT_SPECIES,
} from '../../../src/farmbench/engine/intercropping.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import {
  establishBlock,
  harvestBlock,
  perennialBlockValueCents,
  sellPerennialFruitLot,
  TRAINING_SYSTEM_FACTORS,
} from '../../../src/farmbench/engine/perennial-blocks.ts';
import {
  buildProtectedStructure,
  frostAdjustedForecastMinC,
  frostBufferC,
  protectedCoverAcres,
  protectedStructureCostCents,
} from '../../../src/farmbench/engine/protected-cultivation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  cleanSprayer,
  contaminationFactor,
  inventoryPesticide,
  notifyPollinators,
  PRODUCT_MODE,
  pollinatorNoticeActive,
  registerSprayer,
  sprayEfficacyMultiplier,
} from '../../../src/farmbench/engine/sprayer-hygiene.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  assertTillageSystem,
  tillageConflictReason,
  tillageFuelMultiplier,
  tillageStratifiesPhosphorus,
} from '../../../src/farmbench/engine/tillage-policy.ts';
import {
  raiseTransplants,
  transplantAlerts,
  useTransplantBatch,
} from '../../../src/farmbench/engine/transplants.ts';
import { createPlantingWorkOrder } from '../../../src/farmbench/tools/registry-work-order-planting.ts';

// @lat: [[unit-engine#Engine unit tests#v3-w3b-owned-fixes]]
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function funded(state: FarmState, amountCents: number): FarmState {
  const ledger = postLedgerEntry(state.ledger, state.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents },
    { accountId: 'owner_equity', direction: 'credit', amountCents },
  ]);
  return {
    ...state,
    ledger,
    finance: { ...state.finance, cashCents: amountCents },
  };
}

describe('v3 wave-3b protected cultivation', () => {
  test('structures are priced and carried at covered-footprint cost', () => {
    const fieldId = base().fields[0]?.id ?? 'F-001';
    const expected = protectedStructureCostCents('cold_frame');
    expect(expected).toBe(150_000);
    const built = buildProtectedStructure(
      funded(base(), 20_000_000),
      fieldId,
      'cold_frame',
      base().clock,
    );
    expect(built.ok).toBe(true);
    if (!built.ok) throw new TypeError('build failed');
    expect(built.costCents).toBe(expected);
    expect(
      built.state.structures.find((item) => item.id.startsWith('PROTECTED-'))
        ?.resaleValueCents,
    ).toBe(expected);
    expect(protectedCoverAcres(built.state.fields[0] as never)).toBe(0.25);
  });

  test('cover frost buffer lifts the effective forecast before the gate', () => {
    const field = base().fields[0];
    if (field === undefined) throw new TypeError('no field');
    expect(frostBufferC(field)).toBe(0);
    const covered = {
      ...field,
      protectedStructure: {
        kind: 'greenhouse' as const,
        installedYearIndex: 0,
        installedDay: 1,
      },
    };
    expect(frostBufferC(covered)).toBe(4);
    expect(frostAdjustedForecastMinC(covered, -1.8)).toBe(2.2);
  });
});

describe('v3 wave-3b transplants', () => {
  test('batches expire after their planting window', () => {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const nursery = {
      ...state,
      fields: [
        {
          ...field,
          protectedStructure: {
            kind: 'nursery' as const,
            installedYearIndex: 0,
            installedDay: 1,
          },
        },
      ],
    };
    const raised = raiseTransplants(
      nursery,
      field.id,
      'potato',
      100,
      nursery.clock,
    );
    expect(raised.ok).toBe(true);
    if (!raised.ok || raised.batch === undefined) {
      throw new TypeError('raise failed');
    }
    const batch = raised.batch;
    expect(batch.readyThroughDay).toBeGreaterThan(batch.readyDay);
    const before = { ...nursery.clock, day: batch.readyDay - 1 };
    expect(
      useTransplantBatch(raised.state, field.id, batch.id, before).ok,
    ).toBe(false);
    const after = {
      ...nursery.clock,
      yearIndex: batch.readyThroughYearIndex,
      day: batch.readyThroughDay + 1,
    };
    expect(useTransplantBatch(raised.state, field.id, batch.id, after)).toEqual(
      {
        ok: false,
        code: 'TRANSPLANT_EXPIRED',
        enablingTool: 'raise_transplants',
      },
    );
    const used = useTransplantBatch(raised.state, field.id, batch.id, {
      ...nursery.clock,
      yearIndex: batch.readyYearIndex,
      day: batch.readyDay,
    });
    expect(used.ok).toBe(true);
    if (used.ok) {
      expect(used.state.fields[0]?.transplantBonusPct).toBeGreaterThan(0);
    }
    expect(
      transplantAlerts({ ...raised.state, clock: after })[0]?.severity,
    ).toBe('high');
  });
});

describe('v3 wave-3b sprayer hygiene', () => {
  test('blight fungicide is a published mode and cleanout clears contamination', () => {
    expect(PRODUCT_MODE['fungicide-blight']).toBe('fungicide');
    const baseState = base();
    const state: FarmState = {
      ...baseState,
      inventory: [
        ...baseState.inventory,
        {
          id: 'L-V3-BLIGHT',
          productId: 'fungicide-blight',
          quantity: 10,
          unit: 'L',
          valueCents: 1000,
        },
      ],
    } as FarmState;
    const registered = registerSprayer(state, 'sprayer_pull_60ft', state.clock);
    expect(registered.ok).toBe(true);
    if (!registered.ok) throw new TypeError('register failed');
    expect(
      inventoryPesticide(
        registered.state,
        'fungicide-blight',
        10,
        365,
        state.clock,
        undefined,
        'L-V3-BLIGHT',
      ).ok,
    ).toBe(true);
    const hygiene = registered.state.extendedSystems?.sprayerHygiene;
    if (hygiene === undefined) throw new TypeError('no hygiene seam');
    const dirty: FarmState = {
      ...registered.state,
      extendedSystems: {
        ...registered.state.extendedSystems,
        sprayerHygiene: {
          ...hygiene,
          contaminationByField: { 'F-001': 0.2 },
          contaminationByMachine: { sprayer_pull_60ft: { 'F-001': 0.2 } },
        },
      },
    };
    expect(contaminationFactor(dirty, 'F-001')).toBe(0.2);
    const cleaned = cleanSprayer(dirty, 'sprayer_pull_60ft', dirty.clock);
    expect(cleaned.ok).toBe(true);
    if (cleaned.ok) {
      expect(contaminationFactor(cleaned.state, 'F-001')).toBe(0);
      expect(dirty.finance.cashCents - cleaned.state.finance.cashCents).toBe(
        4_000,
      );
    }
  });

  test('notice and storage effects are derivable from state', () => {
    const baseState = base();
    const state: FarmState = {
      ...baseState,
      apiary: [
        {
          colony: {
            id: 'APIARY-1',
            healthPct: 80,
            population: 20_000,
            honeyKg: 0,
            miteLevel: 0.1,
          },
          valueCents: 25_000,
        },
      ],
      inventory: [
        ...baseState.inventory,
        {
          id: 'L-V3-HERB',
          productId: 'herbicide-grass',
          quantity: 10,
          unit: 'L',
          valueCents: 1000,
        },
      ],
    } as FarmState;
    const registered = registerSprayer(state, 'sprayer_pull_60ft', state.clock);
    if (!registered.ok) throw new TypeError('register failed');
    const notified = notifyPollinators(
      registered.state,
      'F-001',
      'APIARY-1',
      state.clock,
    );
    expect(notified.ok).toBe(true);
    if (notified.ok) {
      expect(pollinatorNoticeActive(notified.state, 'F-001', state.clock)).toBe(
        true,
      );
      expect(pollinatorNoticeActive(notified.state, 'F-002', state.clock)).toBe(
        false,
      );
    }
    const stored = inventoryPesticide(
      registered.state,
      'herbicide-grass',
      10,
      1,
      state.clock,
      undefined,
      'L-V3-HERB',
    );
    expect(stored.ok).toBe(true);
    if (stored.ok) {
      const later = { ...state.clock, day: 200 };
      expect(
        sprayEfficacyMultiplier(
          stored.state,
          'herbicide-grass',
          'F-001',
          later,
        ),
      ).toBeLessThan(1);
    }
  });
});

describe('v3 wave-3b intercropping and grazing', () => {
  test('grazing credits nominal feed value, manure and parasite load', () => {
    const state = base();
    const planted = plantIntercrop(state, 'F-001', 'vetch', state.clock);
    expect(planted.ok).toBe(true);
    if (!planted.ok) throw new TypeError('plant failed');
    const herdState: FarmState = {
      ...planted.state,
      livestock: planted.state.livestock.map((herd) =>
        herd.id === 'H-001' ? { ...herd, speciesId: 'beef_cow_calf' } : herd,
      ),
    };
    const summer = { ...state.clock, day: 150 };
    const grazed = grazeCoverCrop(
      herdState,
      'F-001',
      'H-001',
      2,
      summer,
      'v3-w3b',
    );
    expect(grazed.ok).toBe(true);
    if (!grazed.ok) throw new TypeError('graze failed');
    const herd = grazed.state.livestock.find((item) => item.id === 'H-001');
    expect(herd?.feedReserveValueCents ?? 0).toBeGreaterThan(0);
    expect(herd?.manureKg ?? 0).toBeGreaterThan(0);
    const field = grazed.state.fields.find((item) => item.id === 'F-001');
    expect(field?.intercrop?.grazing[0]?.parasiteLoad ?? 0).toBeGreaterThan(0);
    expect(field?.forageKgHa ?? 0).toBeGreaterThanOrEqual(
      MIN_COVER_FORAGE_KG_HA,
    );
  });

  test('grazing refuses non-ruminants and cover maturity is derived', () => {
    expect(RUMINANT_SPECIES.has('beef_cow_calf')).toBe(true);
    expect(RUMINANT_SPECIES.has('layer')).toBe(false);
    expect(INTERCROP_PROFILES.vetch.nitrogenCreditKgHa).toBe(70);
    const state = base();
    const planted = plantIntercrop(state, 'F-001', 'clover', state.clock);
    if (!planted.ok) throw new TypeError('plant failed');
    const young = planted.state.fields.find((item) => item.id === 'F-001');
    expect(coverTerminationReady(young as never, state.clock)).toBe(false);
    const mature = { ...state.clock, day: state.clock.day + 35 };
    expect(coverTerminationReady(young as never, mature)).toBe(true);
    const layers = {
      ...planted.state,
      livestock: planted.state.livestock.map((herd) =>
        herd.id === 'H-001' ? { ...herd, speciesId: 'layer' } : herd,
      ),
    };
    expect(
      grazeCoverCrop(layers, 'F-001', 'H-001', 2, mature, 'v3-w3b'),
    ).toEqual({ ok: false, code: 'UNSUPPORTED_SPECIES' });
  });
});

describe('v3 wave-3b perennial blocks', () => {
  test('training systems change establishment cost and harvested yield', () => {
    const fieldId = base().fields[0]?.id ?? 'F-001';
    const clock = base().clock;
    const open = establishBlock(
      funded(base(), 400_000_000),
      fieldId,
      'apple',
      'open_center',
      clock,
    );
    const pergola = establishBlock(
      funded(base(), 400_000_000),
      fieldId,
      'apple',
      'pergola',
      clock,
    );
    expect(open.ok).toBe(true);
    expect(pergola.ok).toBe(true);
    if (!open.ok || !pergola.ok) throw new TypeError('establish failed');
    expect(pergola.data['costCents']).toBeGreaterThan(
      open.data['costCents'] as number,
    );
    const field = pergola.state.fields.find((item) => item.id === fieldId);
    if (field === undefined) throw new TypeError('no field');
    expect(perennialBlockValueCents(field, 'apple', 'pergola')).toBe(
      pergola.data['costCents'] as number,
    );
    expect(TRAINING_SYSTEM_FACTORS.pergola.yieldFactor).toBeGreaterThan(1);
    const yearFour = { ...clock, yearIndex: 4, day: 200 };
    const harvested = harvestBlock(pergola.state, fieldId, yearFour, 'v3-w3b');
    expect(harvested.ok).toBe(true);
    if (!harvested.ok) throw new TypeError('harvest failed');
    expect(harvested.data['trainingSystemYieldFactor']).toBe(
      TRAINING_SYSTEM_FACTORS.pergola.yieldFactor,
    );
    const lotId = harvested.data['lotId'] as string;
    const lot = harvested.state.inventory.find((entry) => entry.id === lotId);
    if (lot === undefined) throw new TypeError('missing fruit lot');
    const priced: FarmState = {
      ...harvested.state,
      market: {
        ...harvested.state.market,
        pricesCents: {
          ...(harvested.state.market?.pricesCents ?? {}),
          apple: Math.ceil(lot.valueCents / lot.quantity),
        },
      },
    };
    const sold = sellPerennialFruitLot(priced, lotId, yearFour);
    expect(sold.ok).toBe(true);
    if (sold.ok) {
      expect(sold.state.inventory.some((lot) => lot.id === lotId)).toBe(false);
    }
  });
});

describe('v3 wave-3b tillage policy', () => {
  test('no-till refuses till work and sets its multipliers', () => {
    const field = base().fields[0];
    if (field === undefined) throw new TypeError('no field');
    const noTill = { ...field, tillageSystem: 'no_till' as const };
    expect(tillageConflictReason(noTill, 'till')).toBe('NO_TILL_FORBIDS_TILL');
    expect(() => assertTillageSystem(noTill, 'till')).toThrow();
    expect(() => assertTillageSystem(noTill, 'plant')).not.toThrow();
    expect(tillageFuelMultiplier(noTill)).toBe(0.05);
    expect(tillageStratifiesPhosphorus(noTill)).toBe(true);
  });
});

describe('v3 wave-3b planting work orders', () => {
  test('cold seedbeds refuse zero-yield plantings instead of settling zero', () => {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const frozen = {
      ...state,
      fields: [{ ...field, soil: { ...field.soil, temperatureC: 0 } }],
    };
    const potato = createPlantingWorkOrder(
      frozen,
      { fieldId: field.id, cropId: 'potato', seedUnits: 1_000_000 },
      { catalog, seed: 'v3-w3b' },
    );
    expect(potato.code).toBe('COLD_SEEDBED_ZERO_YIELD');
    const cornFrozen = createPlantingWorkOrder(
      frozen,
      { fieldId: field.id, cropId: 'corn', seedUnits: 1_000_000 },
      { catalog, seed: 'v3-w3b' },
    );
    expect(cornFrozen.code).toBe('COLD_SEEDBED_ZERO_YIELD');
    const chilly: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'L-SEED-CORN',
          productId: 'seed-corn',
          quantity: 1_000_000,
          unit: 'seeds',
          valueCents: 100_000,
        },
      ],
      fields: [{ ...field, soil: { ...field.soil, temperatureC: 10.5 } }],
    };
    const corn = createPlantingWorkOrder(
      chilly,
      { fieldId: field.id, cropId: 'corn', seedUnits: 1_000_000 },
      { catalog, seed: 'v3-w3b' },
    );
    expect(['OK', 'QUEUED']).toContain(corn.code);
    expect(
      (corn.state.workOrders.at(-1)?.effectData as { seedQuality?: number })
        ?.seedQuality,
    ).toBeLessThan(1);
  });

  test('a covered field does not fail the open-field frost gate', () => {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const covered: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'L-SEED-POTATO',
          productId: 'seed-potato',
          quantity: 1_000_000,
          unit: 'lb',
          valueCents: 100_000,
        },
      ],
      fields: [
        {
          ...field,
          soil: { ...field.soil, temperatureC: 25 },
          protectedStructure: {
            kind: 'greenhouse' as const,
            installedYearIndex: 0,
            installedDay: 1,
          },
        },
      ],
    };
    const result = createPlantingWorkOrder(
      covered,
      {
        fieldId: field.id,
        cropId: 'potato',
        seedUnits: 1_000_000,
        forecastMinC: -1.8,
      },
      { catalog, seed: 'v3-w3b' },
    );
    expect(result.code).not.toBe('FROST_RISK');
    const coveredField = covered.fields.find((entry) => entry.id === field.id);
    if (coveredField === undefined) throw new TypeError('no covered field');
    expect(frostBufferC(coveredField)).toBe(4);
    expect(frostAdjustedForecastMinC(coveredField, -1.8)).toBeGreaterThan(-1.8);
  });
});
