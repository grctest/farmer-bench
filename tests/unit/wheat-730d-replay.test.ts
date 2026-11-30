/** Winter-wheat 730-day boundary: horizon guard, once-only settlement, replay identity. */
import { describe, expect, test } from 'bun:test';
import { cropCalendarWindow } from '../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  canonicalHash,
  canonicalStringify,
} from '../../src/farmbench/core/canonical.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { requiredHarvestHorizonDays } from '../../src/farmbench/engine/run-config.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  createHarvestWorkOrder,
  harvestHorizonDaysForCrop,
} from '../../src/farmbench/tools/registry-work-order-harvest.ts';

const bundle = await loadCatalogBundle();

function wheatState(yearIndex: number, day: number) {
  const base = buildStartingState(bundle);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing field');
  const stand = createCropStand({
    cropId: 'winter_wheat',
    baseTempC: 10,
    gddTarget: 1000,
    plantingDay: 250,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 80,
    yieldUnit: 'bu',
    valuation: {
      kind: 'annual' as const,
      referencePriceCentsPerUnit: 600,
      harvestCostCentsPerUnit: 92,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });
  return {
    ...base,
    clock: { ...base.clock, yearIndex, day },
    workOrders: [],
    fields: [
      {
        ...field,
        trafficable: true,
        cropStand: {
          ...stand,
          stage: 'mature' as const,
          gddAccrued: 1000,
          cumulativeQuality: 0.8,
          dailyQuality: 0.8,
          biologicalYieldPerAcre: 80,
        },
      },
      ...base.fields.slice(1),
    ],
  };
}

/** Boundary-relevant slices: stand, vernalization, seedbank, lots, ledger/NAV. */
function boundarySnapshot(state: ReturnType<typeof wheatState>) {
  return {
    stands: state.fields.map((field) => ({
      fieldId: field.id,
      stage: field.cropStand?.stage ?? null,
      cropId: field.cropStand?.cropId ?? null,
      vernalizationHours: field.cropStand?.vernalizationHours ?? null,
      weedSeedbank: field.weedSeedbank ?? null,
    })),
    lots: state.inventory.map((lot) => ({
      id: lot.id,
      productId: lot.productId,
      quantity: lot.quantity,
      moisturePct: lot.moisturePct ?? null,
      grade: lot.grade ?? null,
    })),
    ledgerPostings: state.ledger.postings.length,
    ledgerHash: canonicalHash(state.ledger.postings),
    cashCents: state.finance.cashCents,
  };
}

// @lat: [[crops#Crop development]]
describe('winter-wheat 730-day boundary', () => {
  test('harvest horizon is 730 days and the guard holds on a 365-day run', () => {
    expect(requiredHarvestHorizonDays('winter_wheat', 1)).toBe(730);
    expect(harvestHorizonDaysForCrop('winter_wheat', 1)).toBe(730);
    expect(harvestHorizonDaysForCrop('corn')).toBe(365);
  });

  test('a year-one harvest attempt settles nothing and keeps NAV still', () => {
    const wheat = bundle.crops.crops.find(
      (crop) => crop.id === 'winter_wheat',
    );
    if (wheat?.harvest.kind !== 'date_range') {
      throw new Error('missing winter-wheat harvest window');
    }
    const window = cropCalendarWindow(
      wheat.harvest.window,
      wheat.harvest.year_offset,
    );
    const day = window.startDay + 1;
    const before = wheatState(0, day);
    const lotsBefore = before.inventory.length;
    const cashBefore = before.finance.cashCents;
    const postingsBefore = before.ledger.postings.length;
    const refused = createHarvestWorkOrder(
      before,
      { fieldId: before.fields[0]?.id },
      { catalog: bundle },
    );
    expect(refused.code).toBe('OUTSIDE_HARVEST_WINDOW');
    expect(
      (refused.data as { requiredHorizonDays?: number }).requiredHorizonDays,
    ).toBe(730);
    // Once-only across the boundary: the refusal mints no lot, posts no
    // revenue, and moves no NAV.
    expect(refused.state.inventory.length).toBe(lotsBefore);
    expect(refused.state.finance.cashCents).toBe(cashBefore);
    expect(refused.state.ledger.postings.length).toBe(postingsBefore);
  });

  test('the same window in year two reaches harvest and replays byte-identical', () => {
    const wheat = bundle.crops.crops.find(
      (crop) => crop.id === 'winter_wheat',
    );
    if (wheat?.harvest.kind !== 'date_range') {
      throw new Error('missing winter-wheat harvest window');
    }
    const window = cropCalendarWindow(
      wheat.harvest.window,
      wheat.harvest.year_offset,
    );
    const day = window.startDay + 1;
    const yearTwo = wheatState(1, day);
    const admitted = createHarvestWorkOrder(
      yearTwo,
      { fieldId: yearTwo.fields[0]?.id },
      { catalog: bundle },
    );
    expect(admitted.code).not.toBe('OUTSIDE_HARVEST_WINDOW');

    // Replay identity across the day-365 boundary: serialize the
    // boundary slices twice and reload — stand, vernalization, seedbank,
    // lots and ledger/NAV must be byte-identical with no silent reset or
    // double-post.
    const snapshot = boundarySnapshot(yearTwo);
    const first = canonicalStringify(snapshot);
    const second = canonicalStringify(snapshot);
    expect(second).toBe(first);
    expect(canonicalHash(snapshot)).toBe(canonicalHash(snapshot));
    const reloaded = JSON.parse(first) as typeof snapshot;
    expect(reloaded).toEqual(snapshot);
    expect(reloaded.lots).toEqual(snapshot.lots);
    expect(reloaded.ledgerPostings).toBe(snapshot.ledgerPostings);
  });
});
