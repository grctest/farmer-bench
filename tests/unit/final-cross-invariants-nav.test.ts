/** Acceptance tests for final cross-wave invariants and NAV buckets. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createLivestockSystem } from '../../src/farmbench/engine/livestock.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  computeDetailedNav,
  reconcileNavBreakdown,
} from '../../src/farmbench/engine/scoring.ts';
import {
  assertFieldChemicalState,
  assertStateInvariants,
} from '../../src/farmbench/engine/state/invariants.ts';
import { assertSubscriptions } from '../../src/farmbench/engine/state/invariants-community.ts';
import { assertDiversifiedState } from '../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { weatherForRunDay } from '../../src/farmbench/engine/weather.ts';

const catalog = await loadCatalogBundle();

/** State carrying the optional seams under test. */
function seamState(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    fields: base.fields.map((field, index) =>
      index === 0
        ? {
            ...field,
            energyUse: {
              technology: 'solar' as const,
              installedYearIndex: 0,
              installedDay: 1,
            },
          }
        : field,
    ),
    structures: [
      ...base.structures,
      {
        id: 'EN-1',
        name: 'solar energy installation',
        capacity: 10,
        capacityUnit: 'acres',
        condition: 100,
        resaleValueCents: 60_000,
      },
    ],
    clock: { ...base.clock, yearIndex: 0, day: 100, ticks: 396 },
    extendedSystems: {
      ...base.extendedSystems,
      diversified: {
        events: [],
        energySites: [
          {
            id: 'EN-1',
            fieldId: base.fields[0]?.id ?? 'F-001',
            technology: 'solar',
            acres: 10,
            installedYearIndex: 0,
            installedDay: 1,
            capitalCents: 100_000,
            annualRevenueCents: 10_000,
            decommissionLiabilityCents: 5_000,
            capacityKw: 120,
            performanceRatio: 0.8,
            lastSettledSolarMjTotal: 1_200,
            lastSettledWindMultiplier: 1,
            lastSettledKwhGenerated: 12_000,
            lastSettledConditionFactor: 1,
          },
        ],
        digesters: [
          {
            id: 'DG-1',
            installedYearIndex: 0,
            installedDay: 1,
            capitalCents: 200_000,
            annualRevenueCents: 30_000,
          },
        ],
      },
      infoNetwork: {
        ...(base.extendedSystems?.infoNetwork ?? { rumours: 0 }),
        subscriptionRecords: [
          {
            subscriptionId: 'weather_premium',
            kind: 'weather',
            startedAt: { yearIndex: 0, day: 1 },
            expiresYearIndex: 0,
            expiresDay: 365,
            costCents: 18_000,
            noiseMultiplier: 0.6,
            coveredSourceIds: ['paid_weather_service'],
            lagReductionDays: 0,
          },
        ],
      },
      manureStorage: {
        facilities: [
          {
            id: 'MF-1',
            kind: 'pit',
            capacityKg: 10_000,
            levelKg: 1_000,
            conditionPct: 80,
          },
        ],
        windrows: [],
        hauls: [],
      },
      compliance: {
        ...(base.extendedSystems?.compliance ?? { filings: 0 }),
        manureFacilities: [
          {
            instanceId: 'MF-CATALOG',
            facilityId: 'facility_swine_finisher_small',
          },
        ],
        manureManagementPlan: {
          initialFeePaid: true,
          anniversaryMonth: null,
          initialFiledAt: {
            yearIndex: 0,
            day: 1,
            phase: 'morning',
            ticks: 0,
          },
          filings: [
            {
              id: 'MMP-1',
              kind: 'initial',
              filedAt: { yearIndex: 0, day: 1, phase: 'morning', ticks: 0 },
              coveredCropYearIndices: [0],
              animalUnitCapacity: 1_000,
              facilityInstanceIds: ['MF-CATALOG'],
              manureApplicationRecordIds: [],
              feeCents: 50_000,
              recordsRetainedThroughYearIndex: 5,
              submissionStatus: 'simulation_recorded_unverified',
            },
          ],
        },
      },
    },
  } as FarmState;
}

describe('final-cross field chemical invariants', () => {
  test('bounded non-negative seedbank, carryover and resistance pass', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field, index) =>
        index === 0
          ? {
              ...field,
              weedSeedbank: 0.45,
              herbicideCarryover: 0.2,
              sprayApplications: 2,
            }
          : field,
      ),
    };
    expect(() => assertFieldChemicalState(state)).not.toThrow();
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('negative, unbounded and NaN pressures fail at the state boundary', () => {
    const base = buildStartingState(catalog);
    for (const value of [-0.1, 1.4, Number.NaN]) {
      const state: FarmState = {
        ...base,
        fields: base.fields.map((field, index) =>
          index === 0 ? { ...field, weedSeedbank: value } : field,
        ),
      };
      expect(() => assertFieldChemicalState(state)).toThrow(/weed seedbank/);
    }
    const carryover: FarmState = {
      ...base,
      fields: base.fields.map((field, index) =>
        index === 0 ? { ...field, herbicideCarryover: -1 } : field,
      ),
    };
    expect(() => assertStateInvariants(carryover)).toThrow(/carryover/);
  });
});

describe('final-cross diversified and subscription invariants', () => {
  test('published meter, digester and subscription seams are accepted', () => {
    const state = seamState();
    expect(() => assertDiversifiedState(state)).not.toThrow();
    expect(() => assertSubscriptions(state)).not.toThrow();
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('bad meter, digester and subscription records are rejected', () => {
    const base = seamState();
    const diversified = base.extendedSystems?.diversified;
    if (diversified === undefined) throw new Error('missing diversified seam');
    const badMeter: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        diversified: {
          ...diversified,
          energySites: [
            {
              ...(diversified.energySites[0] as unknown as object),
              lastSettledKwhGenerated: -1,
            },
          ] as unknown as typeof diversified.energySites,
        },
      },
    };
    expect(() => assertDiversifiedState(badMeter)).toThrow(/meter/);
    const badDigester: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        diversified: {
          ...diversified,
          digesters: [
            {
              ...(diversified.digesters[0] as unknown as object),
              capitalCents: -1,
            },
          ] as unknown as typeof diversified.digesters,
        },
      },
    };
    expect(() => assertDiversifiedState(badDigester)).toThrow(/digester/);
    const info = base.extendedSystems?.infoNetwork;
    if (info === undefined) throw new Error('missing info seam');
    const records = info.subscriptionRecords ?? [];
    const badSubscription: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        infoNetwork: {
          ...info,
          subscriptionRecords: [
            {
              ...(records[0] as unknown as object),
              costCents: -1,
            },
          ] as unknown as typeof records,
        },
      },
    };
    expect(() => assertSubscriptions(badSubscription)).toThrow(/subscription/);
  });
});

describe('final-cross NAV buckets', () => {
  test('manure facility value is carried and a paid retained filing is not a liability', () => {
    const state = seamState();
    const nav = computeDetailedNav(state);
    expect(nav.manureFacilityNavCents).toBe(9_600);
    // Paid filing fees are already out of cash; the retention window must not
    // re-carried them as an outstanding liability.
    expect(nav.complianceLiabilityNavCents).toBe(0);
    expect(reconcileNavBreakdown(nav).balanced).toBe(true);
    const expired = computeDetailedNav({
      ...state,
      clock: { ...state.clock, yearIndex: 6 },
    });
    expect(expired.complianceLiabilityNavCents).toBe(0);
    expect(expired.manureFacilityNavCents).toBe(9_600);
  });

  test('absent seams leave both buckets neutral', () => {
    const nav = computeDetailedNav(buildStartingState(catalog));
    expect(nav.manureFacilityNavCents).toBe(0);
    expect(nav.complianceLiabilityNavCents).toBe(0);
  });
});

describe('final-cross heat and parasite NAV pricing', () => {
  // @lat: [[scoring#NAV and outcomes#Single-authority valuation adjustments]]
  test('a hotter, parasitized tick writes the herd NAV bucket down once', () => {
    const seed = 'final-cross-nav-heat';
    const base = buildStartingState(catalog);
    let hotDay = 1;
    for (let day = 1; day <= 365; day += 1) {
      if (
        weatherForRunDay({
          seed,
          yearIndex: base.clock.yearIndex,
          day,
        }).tMaxC >= 34
      ) {
        hotDay = day;
        break;
      }
    }
    const clock = { ...base.clock, day: hotDay, phase: 'night' as const };
    const prepare = (parasiteLoad: number): FarmState => ({
      ...base,
      clock,
      paddocks: [
        {
          id: 'P-NAV',
          acres: 12,
          forageKgHa: 1400,
          restDays: 4,
          parasiteLoad,
        },
      ],
      livestock: base.livestock.map((herd) => ({
        ...herd,
        paddockId: 'P-NAV',
        feedReserveKg: 600,
        feedReserveValueCents: 18_000,
        waterReserveL: 1200,
        healthPct: 100,
      })),
    });
    const system = createLivestockSystem(catalog.animals);
    const tick = (state: FarmState): FarmState =>
      system.run(state, { completedClock: clock, seed }) as FarmState;
    const clean = tick(prepare(0));
    const loaded = tick(prepare(0.8));
    expect(loaded.livestock[0]?.predationLossCents).toBe(0);
    expect(loaded.livestock[0]?.realizedLossCents ?? 0).toBeGreaterThan(
      clean.livestock[0]?.realizedLossCents ?? 0,
    );
    const cleanNav = computeDetailedNav(clean, base);
    const loadedNav = computeDetailedNav(loaded, base);
    expect(loadedNav.environmentalQuality ?? 0).toBeLessThan(
      cleanNav.environmentalQuality ?? 0,
    );
    expect(reconcileNavBreakdown(cleanNav).balanced).toBe(true);
    expect(reconcileNavBreakdown(loadedNav).balanced).toBe(true);
  });
});
