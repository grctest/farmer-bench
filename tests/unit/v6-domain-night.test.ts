/** v6 domain Night and missing product-mechanic regressions (source-only; not run here). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { uniqueNoticeId } from '../../src/farmbench/core/ids.ts';
import {
  buildFishPond,
  fishProvisionalPrice,
} from '../../src/farmbench/engine/animal-enterprises.ts';
import { pairedDisposalClear } from '../../src/farmbench/engine/care.ts';
import { securityStatusView } from '../../src/farmbench/engine/farm-security.ts';
import {
  greenhouseDiseaseFactorForDay,
  greenhouseEnergyFactorForDay,
} from '../../src/farmbench/engine/greenhouse-climate.ts';
import {
  creditGrazedIntake,
  establishPaddock,
  validatePastureAssignment,
} from '../../src/farmbench/engine/housing.ts';
import {
  croppingAcresForLandEnterprise,
  landEnterpriseStatusView,
} from '../../src/farmbench/engine/land-enterprises.ts';
import {
  haulManure,
  MANURE_PROVISIONAL_CENTS_PER_KG,
} from '../../src/farmbench/engine/manure-storage.ts';
import {
  harvestBlock,
  PERENNIAL_PROFILES,
  perennialBlockFactor,
  recordBlockYield,
} from '../../src/farmbench/engine/perennial-blocks.ts';
import { advancePowerNight } from '../../src/farmbench/engine/power-system.ts';
import { advanceWasteNightTick } from '../../src/farmbench/engine/waste-system.ts';
import {
  chooseDisposalMethod,
  predationRisk,
  registerPredation,
  uncollectedCarcassCount,
} from '../../src/farmbench/engine/predation.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { guardianWalkReduction } from '../../src/farmbench/engine/species-husbandry.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  TRANSPLANT_WINDOW_FORECAST_DAYS,
  transplantEstablishmentPreview,
  transplantNightForecast,
  transplantWeatherFactor,
} from '../../src/farmbench/engine/transplants.ts';
import { complianceToolEntries } from '../../src/farmbench/tools/registry/compliance.ts';
import { cropAnimalExpansionToolEntries } from '../../src/farmbench/tools/registry/crop-animal-expansion.ts';

// @lat: [[unit#Unit test suite#v6-domain-night]]
const catalog = await loadCatalogBundle();

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function nightClock(state: FarmState) {
  return { ...state.clock, phase: 'night' as const };
}

function first<T>(items: readonly T[], label: string): T {
  const found = items[0];
  if (found === undefined) throw new Error(`starting state needs ${label}`);
  return found;
}

describe('v6 domain Night wiring', () => {
  test('drainage and waste inspection effects run in the canonical Night pass', () => {
    const state = baseState();
    const clock = nightClock(state);
    const seeded: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        waste: {
          spills: [
            {
              id: 'SPILL-V6',
              material: 'diesel',
              quantity: 3,
              unit: 'L',
              recordedAt: state.clock,
              reportingThresholdStatus: 'unconfigured',
            },
          ],
        },
      },
    };
    const result = advanceWasteNightTick(seeded, clock);
    const inspection = result.notices.filter(
      (notice: { readonly code: string }) => notice.code === 'WASTE_INSPECTION',
    );
    expect(inspection.length).toBe(1);
    expect(inspection[0]?.message).toContain('Waste inspection');
    expect(inspection[0]?.id).toBe(
      uniqueNoticeId(inspection[0]?.id ?? '', seeded.notices),
    );
  });

  test('paired disposal clear and unique notice ids are single authorities', () => {
    const { clearedDeaths, remainingDeaths } = pairedDisposalClear(
      [10, 20],
      [15],
    );
    expect(clearedDeaths).toEqual([10]);
    expect(remainingDeaths).toEqual([20]);
    const notices = [{ id: 'NOTICE-X' }];
    expect(uniqueNoticeId('NOTICE-X', notices)).toBe('NOTICE-X-2');
  });
});

describe('v6 fish pond mechanics', () => {
  test('leased fields are rejected with FIELD_NOT_OWNED and buy_land', () => {
    const state = baseState();
    const field = first(state.fields, 'a field');
    const leased: FarmState = {
      ...state,
      land: {
        ...state.land,
        parcels: state.land.parcels.map((parcel) =>
          parcel.parcelId === field.parcelId
            ? { ...parcel, tenure: 'leased' as const }
            : parcel,
        ),
      },
    };
    const result = buildFishPond(leased, field.id, 1, state.clock);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('FIELD_NOT_OWNED');
      expect(result.enablingTool).toBe('buy_land');
    }
  });

  test('fish price has one provisional authority and the night tool is read-only', () => {
    const price = fishProvisionalPrice();
    expect(price.centsPerLb).toBeGreaterThan(0);
    expect(price.constantId).toBe('fish-cents-per-lb');
    const nightTool = cropAnimalExpansionToolEntries.find(
      (candidate) => candidate.tool.name === 'advance_aquaculture_night',
    );
    expect(nightTool).toBeDefined();
    const state = baseState();
    const result = nightTool?.tool.invoke(
      state,
      {},
      { seed: 'v6-domain-night' },
    );
    expect(result?.state).toBe(state);
    expect(
      (result?.data as Record<string, unknown> | undefined)?.['previewOnly'],
    ).toBe(true);
  });
});

describe('v6 paddock and land-enterprise mechanics', () => {
  test('paddock establishment, intake credit and one assignment validator', () => {
    const state = baseState();
    const field = first(state.fields, 'a field');
    const herd = first(state.livestock, 'a herd');
    const paddocked = establishPaddock(state, {
      id: 'PADDOCK-V6',
      acres: 2,
      forageKgHa: 2_000,
      restDays: 0,
    });
    expect(
      paddocked.paddocks?.some((paddock) => paddock.id === 'PADDOCK-V6'),
    ).toBe(true);
    const credited = creditGrazedIntake(paddocked, herd.id, 40);
    const updated = credited.livestock.find((item) => item.id === herd.id);
    expect(updated?.feedReserveKg ?? 0).toBeGreaterThan(
      herd.feedReserveKg ?? 0,
    );
    expect(
      validatePastureAssignment(state, field.id, field.acres + 1).code,
    ).toBe('CAPACITY_EXCEEDED');
  });

  test('land-enterprise status publishes bands, kinds and clawback previews', () => {
    const status = landEnterpriseStatusView(baseState());
    expect(status.bands.length).toBeGreaterThan(0);
    expect(status.validKinds).toContain('conservation_easement');
    expect(status.clawbackPreviews).toEqual([]);
    expect(
      croppingAcresForLandEnterprise({ acres: 100, enrolledAcres: 5 }),
    ).toBe(95);
  });
});

describe('v6 perennial mechanics', () => {
  test('a one-year-bearing profile monetizes inside the horizon', () => {
    const state = baseState();
    const field = first(state.fields, 'a field');
    expect(PERENNIAL_PROFILES.strawberry?.bearingAgeYears).toBe(1);
    const planted: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              perennialBlock: {
                cropId: 'strawberry' as const,
                trainingSystem: 'open_center' as const,
                establishedYearIndex: state.clock.yearIndex,
                establishedDay: 1,
                cropLoadPct: 75,
                yieldHistory: [],
              },
            }
          : candidate,
      ),
    };
    const harvest = harvestBlock(
      planted,
      field.id,
      { ...state.clock, day: 100 },
      'v6-domain-night',
    );
    expect(harvest.ok).toBe(true);
    if (harvest.ok) expect(harvest.data['valueCents']).toBeGreaterThan(0);
  });

  test('caller-recorded yield is advisory and cannot steer the biennial factor', () => {
    const state = baseState();
    const field = first(state.fields, 'a field');
    const planted = recordBlockYield(
      {
        ...state,
        fields: state.fields.map((candidate) =>
          candidate.id === field.id
            ? {
                ...candidate,
                perennialBlock: {
                  cropId: 'apple' as const,
                  trainingSystem: 'open_center' as const,
                  establishedYearIndex: state.clock.yearIndex - 2,
                  establishedDay: 1,
                  cropLoadPct: 65,
                  yieldHistory: [],
                },
              }
            : candidate,
        ),
      },
      field.id,
      1_000_000,
      state.clock,
      true,
    );
    const withBlock = first(planted.fields, 'the planted field');
    expect(
      withBlock.perennialBlock?.yieldHistory.every(
        (entry) => entry.advisory === true,
      ),
    ).toBe(true);
    expect(
      perennialBlockFactor(withBlock, state.clock, 'v6-domain-night'),
    ).toBeLessThan(1.2);
  });
});

describe('v6 status readouts', () => {
  test('security status publishes coverage, power, remaining days and camera wear', () => {
    const status = securityStatusView(baseState());
    expect(Array.isArray(status.controls)).toBe(true);
    expect(status.powered).toBeTypeOf('boolean');
    expect(status.patrolDaysRemaining).toBeGreaterThanOrEqual(0);
    expect(Array.isArray(status.securityCameras)).toBe(true);
  });

  test('compliance status publishes PPE allocation and annual liability previews', () => {
    const statusTool = complianceToolEntries.find(
      (candidate) => candidate.tool.name === 'get_labour_compliance_status',
    );
    expect(statusTool).toBeDefined();
    const result = statusTool?.tool.invoke(baseState(), {});
    const data = result?.data as Record<string, unknown> | undefined;
    expect(data?.['ppeAllocation']).toBeDefined();
    expect(Array.isArray(data?.['liabilityPreviews'])).toBe(true);
  });
});

describe('v6 weather-derived effects', () => {
  test('greenhouse disease/energy and transplant establishment read live weather', () => {
    const disease = greenhouseDiseaseFactorForDay('v6-domain-night', 200, {
      humidityPct: 85,
      mode: 'closed',
    });
    expect(disease).toBeGreaterThan(0);
    const energy = greenhouseEnergyFactorForDay('v6-domain-night', 200, {
      mode: 'heat',
      setpointC: 22,
    });
    expect(energy).toBeGreaterThanOrEqual(1);
    const factor = transplantWeatherFactor('v6-domain-night', 200);
    expect(factor).toBeGreaterThanOrEqual(0.9);
    expect(factor).toBeLessThanOrEqual(1);
  });

  test('the transplant window forecast reads one authority across a year boundary', () => {
    const batch = { healthPct: 80 };
    const nights = transplantNightForecast(batch, 'v6-domain-night', 0, 360, 6);
    expect(nights).toHaveLength(7);
    expect(nights[0]).toMatchObject({ dayOffset: 0, yearIndex: 0, day: 360 });
    expect(nights[6]).toMatchObject({ dayOffset: 6, yearIndex: 1, day: 1 });
    for (const night of nights) {
      const direct = transplantEstablishmentPreview(
        batch,
        'v6-domain-night',
        night.day,
        night.yearIndex,
      );
      expect(night.nightMinC).toBe(direct.nightMinC);
      expect(night.weatherFactor).toBe(direct.weatherFactor);
      expect(night.effectiveFactor).toBeCloseTo(0.8 * direct.weatherFactor, 10);
    }
    expect(
      transplantNightForecast(batch, 'v6-domain-night', 0, 10, 99),
    ).toHaveLength(TRANSPLANT_WINDOW_FORECAST_DAYS + 1);
  });

  test('manure haul revenue is net of freight in one published readout', () => {
    const state = baseState();
    const seeded: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        manureStorage: {
          facilities: [
            {
              id: 'FACILITY-V6',
              kind: 'stockpile',
              capacityKg: 100_000,
              levelKg: 10_000,
              conditionPct: 100,
            },
          ],
          windrows: [],
          hauls: [],
        },
      },
    };
    const result = haulManure(
      seeded,
      'FACILITY-V6',
      1_000,
      5,
      state.clock,
      true,
      MANURE_PROVISIONAL_CENTS_PER_KG,
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.revenueCents).toBeGreaterThan(0);
      expect(result.data.netProceedsCents).toBe(
        (result.data.revenueCents ?? 0) - (result.data.freightCents ?? 0),
      );
    }
  });
});

describe('v6 predation helper wiring', () => {
  test('guardian walk freshness changes nightly raid risk', () => {
    const state = baseState();
    const herd = first(state.livestock, 'a herd');
    const registered = registerPredation(state, herd.id);
    expect(registered.ok).toBe(true);
    if (!registered.ok) return;
    const withGuard = {
      ...registered.state,
      livestock: registered.state.livestock.map((item) =>
        item.id === herd.id
          ? {
              ...item,
              predation: {
                ...(item.predation as NonNullable<typeof item.predation>),
                controls: [
                  {
                    id: 'GUARD-V6',
                    controlId: 'guardian_dog' as const,
                    installedYearIndex: state.clock.yearIndex,
                    installedDay: 1,
                    permit: false,
                    conditionPct: 100,
                  },
                ],
                guardianWalkYearIndex: state.clock.yearIndex,
                guardianWalkDay: state.clock.day,
              },
            }
          : item,
      ),
    };
    const walked = first(withGuard.livestock, 'a herd');
    const fresh = guardianWalkReduction(walked, state.clock);
    expect(fresh).toBeGreaterThan(0);
    const stale = guardianWalkReduction(walked, {
      ...state.clock,
      yearIndex: state.clock.yearIndex + 1,
    });
    expect(stale).toBeLessThan(fresh);
    expect(
      predationRisk('v6-domain-night', walked, state.clock).probability,
    ).toBeGreaterThanOrEqual(0);
  });

  test('disposal records a care task and pairs deaths one-for-one', () => {
    const source = baseState();
    const state = { ...source, clock: { ...source.clock, day: 3 } };
    const herd = first(state.livestock, 'a herd');
    const registered = registerPredation(state, herd.id);
    expect(registered.ok).toBe(true);
    if (!registered.ok) return;
    const withPendingDeath: FarmState = {
      ...registered.state,
      livestock: registered.state.livestock.map((item) =>
        item.id === herd.id
          ? {
              ...item,
              movements: [
                {
                  id: 'DEATH-PENDING',
                  kind: 'death' as const,
                  head: 1,
                  yearIndex: state.clock.yearIndex,
                  day: 1,
                  note: 'pending',
                },
              ],
            }
          : item,
      ),
    };
    const disposed = chooseDisposalMethod(
      withPendingDeath,
      herd.id,
      'compost',
    );
    expect(disposed.ok).toBe(true);
    if (!disposed.ok) return;
    const updated = disposed.state.livestock.find(
      (item) => item.id === herd.id,
    );
    expect(
      updated?.care?.recentTasks.some((task) => task.task === 'dispose'),
    ).toBe(true);
    const withDeaths: typeof updated = {
      ...(updated as NonNullable<typeof updated>),
      movements: [
        {
          id: 'DEATH-V6-1',
          kind: 'death' as const,
          head: 1,
          yearIndex: state.clock.yearIndex,
          day: 1,
          note: 'v6',
        },
        {
          id: 'DEATH-V6-2',
          kind: 'death' as const,
          head: 1,
          yearIndex: state.clock.yearIndex,
          day: 2,
          note: 'v6',
        },
      ],
    };
    expect(
      uncollectedCarcassCount(withDeaths as NonNullable<typeof updated>),
    ).toBe(1);
  });
});

describe('v6 power Night arithmetic', () => {
  test('outage night charges and burns the same whole litres', () => {
    const state = baseState();
    const seeded: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        power: {
          gridUp: false,
          generatorKw: 10,
          generatorFuelL: 5,
          autoTransfer: true,
          autoTransferSource: 'installed_generator',
          outageDaysRemaining: 2,
        },
      },
    };
    const result = advancePowerNight(seeded);
    const after = result.extendedSystems?.power;
    expect(after?.generatorFuelL).toBe(4);
    expect(result.ledger.postings.length).toBe(
      seeded.ledger.postings.length + 1,
    );
  });
});
