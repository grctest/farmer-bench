/**
 * Round 2, slice 28b: NAV assembly hardening, donated-standing neutrality,
 * structure condition write-down consistency, expired water-right residuals,
 * the published soil-quality basis, and the zone-observation framing contract.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { zoneBriefingAlerts } from '../../../src/farmbench/engine/realism/zone-observation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  SOIL_QUALITY_CENTS_PER_ACRE,
  computeNav,
  environmentalQualityBreakdown,
  forcedLiquidationBreakdown,
  reconcileNavBreakdown,
} from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-28b]]
const catalog = await loadCatalogBundle();
const opening = buildStartingState(catalog);

describe('NAV assembly safety', () => {
  test('positive: a non-finite bucket is rejected with a typed error', () => {
    const poisoned: FarmState = {
      ...opening,
      finance: { ...opening.finance, cashCents: Number.NaN },
    };
    expect(() => computeNav(poisoned)).toThrow(RangeError);
  });

  test('negative: opening NAV stays a safe integer and reconciles', () => {
    const nav = computeNav(opening);
    expect(Number.isSafeInteger(nav.total)).toBe(true);
    expect(reconcileNavBreakdown(nav).balanced).toBe(true);
  });
});

describe('donated standing neutrality', () => {
  function withDonation(standing: number, donated: number): FarmState {
    return {
      ...opening,
      neighbours: [
        { id: 'DONOR-N', standing },
      ] as unknown as FarmState['neighbours'],
      extendedSystems: {
        ...opening.extendedSystems,
        foodBank: {
          donationStandingPoints: donated > 0 ? { 'DONOR-N': donated } : {},
        },
      } as unknown as FarmState['extendedSystems'],
    } as FarmState;
  }

  test('positive: a gift below the neutral line books no NAV credit', () => {
    const before = environmentalQualityBreakdown(
      withDonation(30, 0),
    ).standingCents;
    const after = environmentalQualityBreakdown(
      withDonation(38, 8),
    ).standingCents;
    expect(after).toBe(before);
  });

  test('positive: a gift above the neutral line books no NAV credit either', () => {
    expect(
      environmentalQualityBreakdown(withDonation(78, 8)).standingCents,
    ).toBe(environmentalQualityBreakdown(withDonation(70, 0)).standingCents);
  });

  test('negative: complaint losses after a donation still price', () => {
    expect(
      environmentalQualityBreakdown(withDonation(40, 8)).standingCents,
    ).toBeLessThan(
      environmentalQualityBreakdown(withDonation(50, 0)).standingCents,
    );
  });
});

describe('structure write-down consistency', () => {
  type NavStructure = FarmState['structures'][number] & {
    readonly fullResaleValueCents?: number;
  };

  function withStructures(
    structures: readonly NavStructure[],
  ): FarmState {
    return {
      ...opening,
      structures,
      fields: [],
      neighbours: [],
      apiary: [],
      livestock: [],
      inventory: [],
      machinery: { ...opening.machinery, machines: [] },
      land: { ...opening.land, parcels: [] },
      extendedSystems: {
        ...opening.extendedSystems,
        infrastructure: {
          ...opening.extendedSystems?.infrastructure,
          assets: [],
        },
      },
    } as unknown as FarmState;
  }

  const bare = withStructures([]);
  const unstamped: NavStructure = {
    id: 'STRUCT-PLAIN',
    name: 'Plain barn',
    capacity: 1,
    capacityUnit: 'bu',
    condition: 50,
    resaleValueCents: 50_000,
  };
  const worn: NavStructure = {
    id: 'STRUCT-WORN',
    name: 'Worn barn',
    capacity: 1,
    capacityUnit: 'bu',
    condition: 40,
    resaleValueCents: 40_000,
    fullResaleValueCents: 100_000,
  };
  const wrecked: NavStructure = {
    ...worn,
    id: 'STRUCT-WRECK',
    condition: 20,
    resaleValueCents: 20_000,
  };
  const broken: NavStructure = {
    ...unstamped,
    id: 'STRUCT-BROKEN',
    condition: 0,
  };

  test('positive: an unstamped structure is carried once at its resale basis', () => {
    const state = withStructures([unstamped]);
    const quality = environmentalQualityBreakdown(state);
    expect(quality.structureConditionCents).toBe(0);
    expect(computeNav(state).structures - computeNav(bare).structures).toBe(
      50_000,
    );
  });

  test('negative: a condition-0 unstamped structure carries no value', () => {
    const state = withStructures([broken]);
    const quality = environmentalQualityBreakdown(state);
    expect(
      computeNav(state).structures -
        computeNav(bare).structures +
        quality.structureConditionCents,
    ).toBe(0);
  });

  test('positive: the forced basis values a worn structure at the structures haircut', () => {
    const state = withStructures([worn]);
    const quality = environmentalQualityBreakdown(state);
    expect(quality.structureConditionCents).toBe(-60_000);

    expect(
      computeNav(state).structures -
        computeNav(bare).structures +
        quality.structureConditionCents,
    ).toBe(40_000);

    const forced = forcedLiquidationBreakdown(state);
    const bareForced = forcedLiquidationBreakdown(bare);
    const forcedContribution =
      forced.structures -
      bareForced.structures +
      ((forced.environmentalQuality ?? 0) -
        (bareForced.environmentalQuality ?? 0));
    expect(forcedContribution).toBe(20_000);
  });

  test('negative: heavy wear cannot make the forced structure contribution negative', () => {
    const forced = forcedLiquidationBreakdown(withStructures([wrecked]));
    const bareForced = forcedLiquidationBreakdown(bare);
    const forcedContribution =
      forced.structures -
      bareForced.structures +
      ((forced.environmentalQuality ?? 0) -
        (bareForced.environmentalQuality ?? 0));
    expect(forcedContribution).toBe(10_000);
    expect(forcedContribution).toBeGreaterThanOrEqual(0);
  });
});

describe('water-right residual', () => {
  type WaterRight = NonNullable<
    NonNullable<FarmState['water']>['rights']
  >[number];

  function waterRight(expiresYearIndex?: number): WaterRight {
    return {
      id: 'WR-TEST',
      sourceType: 'well',
      acres: 40,
      annualLimitMl: 40,
      usedMl: 0,
      ...(expiresYearIndex === undefined ? {} : { expiresYearIndex }),
    } as unknown as WaterRight;
  }

  function withWaterRights(
    rights: readonly WaterRight[],
    yearIndex = 0,
  ): FarmState {
    return {
      ...opening,
      clock: { ...opening.clock, yearIndex },
      water: { ...opening.water, rights },
    } as unknown as FarmState;
  }

  test('positive: an expired right carries no NAV residual', () => {
    expect(computeNav(withWaterRights([waterRight(3)], 5)).waterRights).toBe(0);
  });

  test('negative: live and open-ended rights keep the per-acre residual', () => {
    expect(
      computeNav(withWaterRights([waterRight(9)], 5)).waterRights,
    ).toBe(40_000);
    expect(computeNav(withWaterRights([waterRight()], 5)).waterRights).toBe(
      40_000,
    );
  });

  test('negative: only the expired right is dropped from a mixed holding', () => {
    const mixed = computeNav(
      withWaterRights([waterRight(9), { ...waterRight(3), id: 'WR-OLD' }], 5),
    );
    expect(mixed.waterRights).toBe(40_000);
  });
});

describe('soil quality basis', () => {
  function withFieldSoil(
    nitrogenKgHa: number,
    phosphorusKgHa: number,
    potassiumKgHa: number,
  ): FarmState {
    const field = opening.fields[0];
    if (field === undefined) throw new Error('seed farm has no fields');
    return {
      ...opening,
      fields: [
        {
          ...field,
          acres: 10,
          compaction: 0,
          deepCompaction: 0,
          stoneLoad: 0,
          soil: {
            ...(field.soil ?? {}),
            nitrogenKgHa,
            phosphorusKgHa,
            potassiumKgHa,
          },
        },
      ],
      structures: [],
      neighbours: [],
      apiary: [],
      livestock: [],
      inventory: [],
    } as unknown as FarmState;
  }

  test('positive: the exported per-acre basis prices the soil bucket', () => {
    const quality = environmentalQualityBreakdown(
      withFieldSoil(95 * 3, 38 * 3, 200 * 3),
    );
    // Triple sufficiency clamps the quality factor at 1.1: +10% of the basis.
    expect(quality.soilQualityCents).toBe(
      Math.round(10 * SOIL_QUALITY_CENTS_PER_ACRE * 0.1),
    );
  });

  test('negative: reference-level soil is exactly neutral', () => {
    const quality = environmentalQualityBreakdown(withFieldSoil(95, 38, 200));
    expect(quality.soilQualityCents).toBe(0);
  });
});

describe('zone briefing framing', () => {
  test('positive: a zone-less state yields no zone briefing alerts', () => {
    const zoneLess: FarmState = {
      ...opening,
      fields: [],
      livestock: [],
      workOrders: [],
    };
    expect(zoneBriefingAlerts(zoneLess)).toEqual([]);
  });

  test('negative: a stressed zone still yields its briefing alert', () => {
    const zoned = {
      ...opening,
      fields: [
        { id: 'F-1', acres: 10, zones: [{ id: 'Z-1', pestLevel: 0.8 }] },
      ],
      livestock: [],
      workOrders: [],
    } as unknown as FarmState;
    expect(
      zoneBriefingAlerts(zoned).some((alert) =>
        alert.id.startsWith('ZONE_STRESS_ALERT'),
      ),
    ).toBe(true);
  });
});
