/** Honey buyer bands: lineage, grade, standing authority, cap and observation terms. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  buyerChannelCapacityLb,
  buyerStanding,
  buyerStandingPremiumPct,
} from '../../../src/farmbench/engine/apiary-quality.ts';
import {
  bindObservationCatalog,
  buildSalesObservationSlices,
} from '../../../src/farmbench/engine/observe-views.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { derivedApiaryBuyerStanding } from '../../../src/farmbench/engine/specialty-contracts.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { manageBees } from '../../../src/farmbench/tools/livestock/registry-livestock-bees.ts';
import { sellLivestockProduct } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { foundationToolEntries } from '../../../src/farmbench/tools/registry/foundation.ts';

// @lat: [[unit-engine#Engine unit tests#honey buyer bands]]
const catalog = await loadCatalogBundle();
bindObservationCatalog(catalog);

function settledContracts(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: `POLL-${index}`,
    yearIndex: 0,
    startDay: 1,
    endDay: 300,
    feeCentsPerHive: 5_000,
    colonyIds: ['B-001'],
    acceptedYearIndex: 0,
    acceptedDay: 1,
    status: 'settled' as const,
    pollinationDelivered: true,
  }));
}

function establishedEvening(honeyKg = 100, healthPct = 80): FarmState {
  const initial = buildStartingState(catalog);
  const established = manageBees(initial, { action: 'establish' }, { catalog });
  if (established.code !== 'OK') throw new Error('establish failed');
  return {
    ...established.state,
    clock: { ...established.state.clock, phase: 'evening' as const },
    apiary: established.state.apiary.map((entry) => ({
      ...entry,
      colony: { ...entry.colony, honeyKg, healthPct },
    })),
  };
}

function honeyLot(
  grade: string,
  quantity = 100,
  origin = { apiaryId: 'B-001', day: 1, yearIndex: 0 },
): FarmState['inventory'][number] {
  return {
    id: 'HNY-TEST-1',
    productId: 'honey_extracted',
    quantity,
    unit: 'lb',
    valueCents: quantity * 500,
    grade,
    origin,
  };
}

describe('honey buyer bands', () => {
  test('harvest stamps apiary lineage and the lot sells at the catalog quote', () => {
    const state = establishedEvening();
    const harvested = manageBees(state, { action: 'harvest' }, { catalog });
    expect(harvested.code).toBe('OK');
    const lot = harvested.state.inventory.find(
      (entry) => entry.productId === 'honey_extracted',
    );
    expect(lot?.origin).toMatchObject({ apiaryId: 'B-001' });
    expect(lot?.grade).toBe('A');

    const sold = sellLivestockProduct(
      harvested.state,
      { product: 'honey_extracted', qty: 100 },
      { catalog },
    );
    expect(sold.code).toBe('OK');
    expect(sold.data).toMatchObject({
      priceCentsPerUnit: 500,
      buyerBand: 'watch',
      channelCapacityLb: 100,
      buyerStandingPremiumPct: 0,
      honeyGrade: 'A',
      honeyGradeMultiplier: 1,
    });
  });

  test('harvest grade carries the colony health penalty instead of re-grading at sale', () => {
    const sick = manageBees(
      establishedEvening(100, 40),
      { action: 'harvest' },
      { catalog },
    );
    expect(sick.code).toBe('OK');
    expect(sick.data).toMatchObject({ honeyGrade: 'B' });
    const lot = sick.state.inventory.find(
      (entry) => entry.productId === 'honey_extracted',
    );
    expect(lot?.grade).toBe('B');

    const sold = sellLivestockProduct(
      sick.state,
      { product: 'honey_extracted', qty: 100 },
      { catalog },
    );
    expect(sold.code).toBe('OK');
    expect(sold.data).toMatchObject({
      priceCentsPerUnit: 450,
      honeyGrade: 'B',
      honeyGradeMultiplier: 0.9,
    });
  });

  test('a lot graded at harvest is not dragged down by another colony', () => {
    const state = establishedEvening();
    const lead = state.apiary[0];
    if (lead === undefined) throw new Error('no colony');
    const sickSibling = {
      ...lead,
      colony: {
        ...lead.colony,
        id: 'B-002',
        healthPct: 30,
        chemicalResidueViolation: true,
      },
    };
    const sold = sellLivestockProduct(
      {
        ...state,
        apiary: [...state.apiary, sickSibling],
        inventory: [
          honeyLot('A', 100, { apiaryId: 'B-001', day: 1, yearIndex: 0 }),
        ],
      },
      { product: 'honey_extracted', qty: 100 },
      { catalog },
    );
    expect(sold.code).toBe('OK');
    expect(sold.data).toMatchObject({
      priceCentsPerUnit: 500,
      honeyGrade: 'A',
    });
  });

  test('harvest writes the state-derived standing record with premiumPct', () => {
    const withContracts = {
      ...establishedEvening(),
      apiaryContracts: settledContracts(10),
    };
    const derived = derivedApiaryBuyerStanding(withContracts);
    expect(derived.band).toBe('preferred');

    const harvested = manageBees(
      withContracts,
      { action: 'harvest' },
      { catalog },
    );
    expect(harvested.code).toBe('OK');
    expect(harvested.state.apiary[0]?.buyerStanding).toMatchObject({
      band: 'preferred',
      premiumPct: 6,
      deliveredContracts: 10,
    });

    // Same-day sale uses the derived band (no Night pass needed) and pays +6%.
    const sold = sellLivestockProduct(
      harvested.state,
      { product: 'honey_extracted', qty: 200 },
      { catalog },
    );
    expect(sold.code).toBe('OK');
    expect(sold.data).toMatchObject({
      buyerBand: 'preferred',
      channelCapacityLb: 2000,
      buyerStandingPremiumPct: 6,
      honeyBuyerPriceMultiplier: 1.06,
      priceCentsPerUnit: 500,
      revenueCents: 106_000,
    });
  });

  test('a persisted suspension downgrades, a forged band cannot upgrade', () => {
    const state = establishedEvening();
    const forged = {
      ...state,
      inventory: [honeyLot('A', 200)],
      apiary: state.apiary.map((entry) => ({
        ...entry,
        buyerStanding: { score: 100, band: 'preferred' as const },
      })),
    };
    const capped = sellLivestockProduct(
      forged,
      { product: 'honey_extracted', qty: 200 },
      { catalog },
    );
    expect(capped.code).toBe('BUYER_CHANNEL_CAP');
    expect(capped.data).toMatchObject({ band: 'watch', saleableLb: 100 });

    const suspended = {
      ...state,
      inventory: [honeyLot('A', 10)],
      apiary: state.apiary.map((entry) => ({
        ...entry,
        buyerStanding: { score: 0, band: 'suspended' as const },
      })),
    };
    const blocked = sellLivestockProduct(
      suspended,
      { product: 'honey_extracted', qty: 10 },
      { catalog },
    );
    expect(blocked.code).toBe('BUYER_SUSPENDED');
  });

  test('a mismatched persisted premiumPct cannot change the band-derived multiplier', () => {
    const state = establishedEvening();
    const stale = {
      ...state,
      inventory: [honeyLot('A', 100)],
      apiaryContracts: settledContracts(10),
      apiary: state.apiary.map((entry) => ({
        ...entry,
        buyerStanding: {
          score: 90,
          band: 'preferred' as const,
          premiumPct: -15,
        },
      })),
    };
    const sold = sellLivestockProduct(
      stale,
      { product: 'honey_extracted', qty: 100 },
      { catalog },
    );
    expect(sold.code).toBe('OK');
    expect(sold.data).toMatchObject({
      buyerBand: 'preferred',
      buyerStandingPremiumPct: 6,
      honeyBuyerPriceMultiplier: 1.06,
    });
  });

  test('buyerChannelCapacityLb publishes the band ladder', () => {
    expect(buyerChannelCapacityLb('preferred')).toBe(2000);
    expect(buyerChannelCapacityLb('reliable')).toBe(500);
    expect(buyerChannelCapacityLb('watch')).toBe(100);
    expect(buyerChannelCapacityLb('suspended')).toBe(0);
    expect(buyerChannelCapacityLb('unknown')).toBe(500);
  });

  test('year-zero delivered contracts can reach preferred standing', () => {
    const preferred = buyerStanding({
      deliveredContracts: 10,
      missedContracts: 0,
      residueViolations: 0,
      yearsTrading: 1,
    });
    expect(preferred.band).toBe('preferred');
    expect(buyerStandingPremiumPct(preferred.band)).toBe(6);

    const fresh = buyerStanding({
      deliveredContracts: 0,
      missedContracts: 0,
      residueViolations: 0,
      yearsTrading: 1,
    });
    expect(fresh.band).toBe('watch');
  });

  test('observation quotes the honey lot and publishes buyer terms and capacity hints', () => {
    const harvested = manageBees(
      establishedEvening(),
      { action: 'harvest' },
      { catalog },
    );
    expect(harvested.code).toBe('OK');
    const slices = buildSalesObservationSlices(harvested.state, true);
    const honeyRow = slices?.saleableLots?.find(
      (row) => row.cropId === 'honey_extracted',
    );
    expect(honeyRow).toMatchObject({
      basePriceCentsPerUnit: 500,
      gradeDiscountRate: 0,
      buyerStandingMultiplier: 1,
      netQuoteCentsPerUnit: 500,
      spotQuoteCentsPerUnit: 500,
      enablingTool: 'sell_product',
    });
    expect(slices?.credentials?.honeyBuyer).toMatchObject({
      band: 'watch',
      premiumPct: 0,
      channelCapacityLb: 100,
      enablingTool: 'sell_product',
      extractionBookingTool: 'manage_bees action=stand_upkeep',
    });
    expect(slices?.credentials?.honeyCapacity).toMatchObject({
      buyerChannelCapacityLb: 100,
      extractionBookingTool: 'manage_bees action=stand_upkeep',
    });
  });

  test('get_apiary_quality returns derived standing, premium and channel cap', () => {
    const state = {
      ...establishedEvening(),
      apiaryContracts: settledContracts(10),
    };
    const entry = foundationToolEntries.find(
      (candidate) => candidate.tool.name === 'get_apiary_quality',
    );
    if (entry === undefined) throw new Error('get_apiary_quality not found');
    const result = entry.tool.invoke(
      state,
      { colonyId: '' },
      { catalog, seed: 'honey-bands-test' },
    );
    expect(result.code).toBe('OK');
    const colonies = (result.data as { colonies: { buyerStanding: unknown }[] })
      .colonies;
    expect(colonies[0]?.buyerStanding).toMatchObject({
      score: 90,
      band: 'preferred',
      premiumPct: 6,
      channelCapacityLb: 2000,
    });
  });
});
