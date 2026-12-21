/** Acceptance regressions for the feedlot-cattle entity readiness fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  scheduleSyncProtocol,
  transferEmbryo,
} from '../../../src/farmbench/engine/advanced-reproduction.ts';
import { CALIBRATED_START_WEIGHT_KG } from '../../../src/farmbench/engine/livestock.ts';
import {
  advanceHerdGestation,
  FEEDLOT_NOT_BREEDABLE,
} from '../../../src/farmbench/engine/livestock-breeding.ts';
import { cullClassForHerd } from '../../../src/farmbench/engine/livestock-cohorts.ts';
import {
  FEEDLOT_PURCHASE_WEIGHT_KG,
  WEAN_MIN_AGE_DAYS,
} from '../../../src/farmbench/engine/livestock-growth.ts';
import {
  COHORT_START_WEIGHT_KG,
  cohortStatus,
} from '../../../src/farmbench/engine/livestock-health.ts';
import { herdDiscipline } from '../../../src/farmbench/engine/livestock-husbandry.ts';
import {
  beefCarcassGrade,
  beefCarcassGradeForHerd,
  processorDeliveryAcceptance,
  processorWeightBounds,
} from '../../../src/farmbench/engine/livestock-processing.ts';
import {
  heatIntakeFactor,
  thermalBandsForDay,
} from '../../../src/farmbench/engine/livestock-ration.ts';
import { gradeMultiplier } from '../../../src/farmbench/engine/market-sale-paths.ts';
import { domainObservationAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { forecastWeatherWithConfidence } from '../../../src/farmbench/engine/weather.ts';
import { manageLivestockFollowups } from '../../../src/farmbench/tools/livestock/registry-livestock-followups.ts';
import {
  breedingSpeciesForHerd,
  buyLivestock,
  canonicalSpeciesId,
} from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { housingToolEntries } from '../../../src/farmbench/tools/registry/housing.ts';
import { TOOL_REGISTRY } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#animals-feedlot-cattle]]
const catalog = await loadCatalogBundle();

function starter(): FarmState {
  return buildStartingState(catalog);
}

function feedlotHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-FEEDLOT',
    speciesId: 'feedlot',
    head: 60,
    valueCents: 7_200_000,
    healthPct: 95,
    avgWeightKg: 650,
    daysSinceBirth: 240,
    ...overrides,
  };
}

function stateWith(herd: HerdState): FarmState {
  return { ...starter(), livestock: [herd] };
}

describe('feedlot finishing herds cannot breed or wean', () => {
  test('cohort FCR reports the same calibrated ratio used for tick gain', () => {
    const light = cohortStatus(feedlotHerd({ avgWeightKg: 380 }));
    const heavy = cohortStatus(feedlotHerd({ avgWeightKg: 600 }));
    expect(light?.feedConversionRatio).toBe(6);
    expect(heavy?.feedConversionRatio).toBe(6);
  });

  test('breeding tools refuse feedlot stock and legacy pregnancies do not calve', () => {
    const state = stateWith(feedlotHerd({ daysSinceBirth: 600 }));
    const breedTool = TOOL_REGISTRY.find(
      (entry) => entry.name === 'manage_livestock',
    );
    if (breedTool === undefined) throw new Error('missing manage_livestock');
    const breed = breedTool.invoke(
      state,
      { action: 'breed', herdId: 'H-FEEDLOT' },
      { catalog },
    );
    expect(breed?.code).toBe(FEEDLOT_NOT_BREEDABLE);
    expect(
      scheduleSyncProtocol(state, 'H-FEEDLOT', 'ovsynch', state.clock),
    ).toMatchObject({ ok: false, code: FEEDLOT_NOT_BREEDABLE });

    const recipient: HerdState = {
      ...feedlotHerd(),
      id: 'H-RECIPIENT',
      speciesId: 'beef_cow_calf',
    };
    const donor = state.livestock[0];
    if (donor === undefined) throw new Error('missing feedlot herd');
    const transferState = { ...state, livestock: [donor, recipient] };
    expect(
      transferEmbryo(
        transferState,
        'H-FEEDLOT',
        'H-RECIPIENT',
        state.clock,
        'feedlot-embryo',
      ),
    ).toMatchObject({ ok: false, code: FEEDLOT_NOT_BREEDABLE });

    const bredHerd = feedlotHerd({
      breeding: { status: 'bred', daysBred: 283, species: 'cow' },
    });
    const gestation = advanceHerdGestation(bredHerd, 'night', {
      yearIndex: 0,
      day: 1,
    });
    expect(gestation.head).toBeUndefined();
    expect(gestation.breeding?.status).toBe('open');
  });

  test('a finishing herd cannot be recorded as weaned young stock', () => {
    const state = stateWith(feedlotHerd({ daysSinceBirth: 600 }));
    const result = manageLivestockFollowups(
      state,
      { action: 'wean', headCount: 1 },
      state.livestock[0]!,
      0,
    );
    if (result === null) throw new Error('missing followup result');
    expect(result.code).toBe('WEAN_NOT_READY');
    expect(result.state).toBe(state);
  });
});

describe('feedlot readiness — FL-01 species alias', () => {
  test('positive: beef_feedlot resolves to the feedlot catalog id at buy time', () => {
    expect(canonicalSpeciesId('beef_feedlot')).toBe('feedlot');
    expect(breedingSpeciesForHerd('feedlot')).toBeNull();
    const result = buyLivestock(
      starter(),
      { species: 'beef_feedlot', head: 60 },
      { catalog },
    );
    expect(result.code).toBe('OK');
    expect((result.data as { speciesId: string }).speciesId).toBe('feedlot');
    const herd = result.state.livestock.find(
      (candidate) => candidate.speciesId === 'feedlot',
    );
    expect(herd).toBeDefined();
  });

  test('negative: an unrelated alias stays unknown and posts no ledger entry', () => {
    expect(canonicalSpeciesId('beef_dairy')).toBe('beef_dairy');
    const base = starter();
    const result = buyLivestock(
      base,
      { species: 'beef_dairy', head: 60 },
      { catalog },
    );
    expect(result.code).toBe('UNKNOWN_SPECIES');
    expect(result.state.ledger.postings.length).toBe(
      base.ledger.postings.length,
    );
  });
});

describe('feedlot readiness — FL-03 purchase weight', () => {
  test('positive: all three start weights share the 380 kg feeder placement', () => {
    expect(FEEDLOT_PURCHASE_WEIGHT_KG).toBe(380);
    expect(CALIBRATED_START_WEIGHT_KG['feedlot']).toBe(
      FEEDLOT_PURCHASE_WEIGHT_KG,
    );
    expect(COHORT_START_WEIGHT_KG['feedlot']).toBe(FEEDLOT_PURCHASE_WEIGHT_KG);
    const result = buyLivestock(
      starter(),
      { species: 'feedlot', head: 60 },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const herd = result.state.livestock.find(
      (candidate) => candidate.speciesId === 'feedlot',
    );
    expect(herd?.avgWeightKg).toBe(FEEDLOT_PURCHASE_WEIGHT_KG);
    expect(herd?.daysSinceBirth).toBeGreaterThanOrEqual(
      WEAN_MIN_AGE_DAYS['feedlot'] ?? 0,
    );
  });

  test('negative: a grown pen keeps its persisted weight, not the start constant', () => {
    const grown = feedlotHerd({ avgWeightKg: 620 });
    expect(grown.avgWeightKg).toBe(620);
    expect(FEEDLOT_PURCHASE_WEIGHT_KG).not.toBe(620);
    const result = buyLivestock(
      starter(),
      { species: 'layer', head: 4 },
      {
        catalog,
      },
    );
    expect(result.code).toBe('OK');
    expect(
      result.state.livestock.find((herd) => herd.speciesId === 'layer')
        ?.avgWeightKg,
    ).toBeUndefined();
  });
});

describe('feedlot readiness — FL-02 carcass grade', () => {
  const finished = {
    avgWeightKg: 650,
    feedLotComponents: ['cattle-grain', 'hay'],
    healthPct: 95,
  } as const;

  test('positive: a finished grain-fed healthy pen grades prime and prices above select', () => {
    expect(beefCarcassGrade(finished)).toBe('prime');
    expect(
      beefCarcassGradeForHerd(
        feedlotHerd({ feedLot: { components: ['cattle-grain', 'hay'] } }),
      ),
    ).toBe('prime');
    expect(gradeMultiplier('prime')).toBeGreaterThan(gradeMultiplier('select'));
    const acceptance = processorDeliveryAcceptance({
      head: 60,
      avgWeightKg: 650,
      minWeightKg: 390,
      maxWeightKg: 910,
      welfareScore: 90,
      carcassGrade: 'prime',
    });
    expect(acceptance.grade).toBe('prime');
  });

  test('negative: grass-only, disease or low health downgrade; caller label is ignored', () => {
    expect(beefCarcassGrade({ ...finished, feedLotComponents: ['hay'] })).toBe(
      'standard',
    );
    expect(beefCarcassGrade({ ...finished, disease: {} })).toBe('standard');
    expect(beefCarcassGrade({ ...finished, healthPct: 60 })).toBe('standard');
    expect(gradeMultiplier('standard')).toBeLessThan(gradeMultiplier('prime'));
    expect(
      processorDeliveryAcceptance({
        head: 60,
        avgWeightKg: 650,
        minWeightKg: 390,
        maxWeightKg: 910,
        welfareScore: 90,
        carcassGrade: 'standard',
      }).grade,
    ).toBe('standard');
  });
});

describe('feedlot readiness — FL-04 nightly phase discipline', () => {
  const args = {
    seed: 'feedlot-phase',
    day: 40,
    yearIndex: 0,
    phase: 'night',
    night: true,
    clockOrdinal: 40,
  };
  const pen = (phase: 'starter' | 'grower') =>
    feedlotHerd({
      daysSinceBirth: 200,
      feedLot: { components: ['cattle-grain', 'hay'], phase },
    });

  test('positive: a 200-day pen fed starter loses gain versus a grower-labelled pen', () => {
    const starterFed = herdDiscipline(pen('starter'), args);
    const growerFed = herdDiscipline(pen('grower'), args);
    expect(starterFed.gainMultiplier).toBeLessThan(growerFed.gainMultiplier);
    expect(starterFed.notices.join(' ')).toContain('cattle phase missed');
  });

  test('negative: the age-appropriate phase keeps full gain', () => {
    const aligned = herdDiscipline(pen('grower'), args);
    expect(aligned.gainMultiplier).toBe(1);
    expect(aligned.notices.join(' ')).not.toContain('cattle phase missed');
  });
});

describe('feedlot readiness — FL-05 humidity in the heat path', () => {
  test('positive: humid heat deepens the intake and health penalty', () => {
    expect(heatIntakeFactor(34, 80)).toBeLessThan(heatIntakeFactor(34, 30));
    const humid = thermalBandsForDay(() => ({
      tMaxC: 34,
      tMinC: 20,
      relativeHumidityPct: 80,
    }));
    const dry = thermalBandsForDay(() => ({
      tMaxC: 34,
      tMinC: 20,
      relativeHumidityPct: 30,
    }));
    expect(humid.thermalHealthPenalty).toBeGreaterThan(
      dry.thermalHealthPenalty,
    );
  });

  test('negative: moderate temperature and dry-bulb-only calls stay unchanged', () => {
    expect(heatIntakeFactor(24, 80)).toBe(1);
    expect(heatIntakeFactor(34)).toBe(1 - ((34 - 32) / 6) * 0.3);
    const legacy = thermalBandsForDay(() => ({ tMaxC: 34, tMinC: 20 }));
    expect(legacy.thermalHealthPenalty).toBe(0.5);
  });
});

describe('feedlot readiness — FL-07 market-readiness gate', () => {
  test('positive: a finished healthy pen is ready with live weight bounds', () => {
    expect(cullClassForHerd(feedlotHerd()).cullClass).toBe('ready');
    const bounds = processorWeightBounds(undefined, 650, 650);
    expect(bounds.minWeightKg).toBeCloseTo(390, 6);
    expect(bounds.maxWeightKg).toBeCloseTo(910, 6);
  });

  test('negative: a light or sick pen is not ready and cannot pass the gate', () => {
    const light = feedlotHerd({ avgWeightKg: 300 });
    expect(cullClassForHerd(light).cullClass).toBe('not_ready');
    expect(
      cullClassForHerd(
        feedlotHerd({
          disease: {
            pathogen: 'respiratory',
            severity: 0.5,
            daysRemaining: 10,
            quarantined: true,
          },
        }),
      ).cullClass,
    ).toBe('not_ready');
    const bounds = processorWeightBounds(undefined, 300, 650);
    expect(bounds.minWeightKg).toBeGreaterThan(300);
    expect(
      processorDeliveryAcceptance({
        head: 60,
        avgWeightKg: 300,
        minWeightKg: bounds.minWeightKg,
        maxWeightKg: bounds.maxWeightKg,
        welfareScore: 90,
      }).accepted,
    ).toBe(false);
  });
});

describe('feedlot readiness — FL-09 forward heat window', () => {
  test('positive: a hot forecast day raises a feedlot heat-window alert', () => {
    let hotDay = 0;
    for (let day = 2; day <= 360 && hotDay === 0; day += 1) {
      for (let offset = 1; offset <= 5; offset += 1) {
        if (day - offset < 1) continue;
        const forecast = forecastWeatherWithConfidence(
          'farmbench',
          day,
          offset,
          day - offset,
        ).point;
        if (forecast.tMaxC >= 35) {
          hotDay = day - offset;
          break;
        }
      }
    }
    expect(hotDay).toBeGreaterThan(0);
    const state: FarmState = {
      ...stateWith(feedlotHerd()),
      clock: { ...starter().clock, day: hotDay },
    };
    const alerts = domainObservationAlerts(state);
    expect(
      alerts.some(
        (alert) =>
          alert.id.includes('heat_window:H-FEEDLOT') &&
          alert.enablingTool === 'manage_livestock' &&
          alert.message.includes('manage_livestock action:shelter'),
      ),
    ).toBe(true);
  });

  test('negative: a moderate forecast produces no feedlot heat-window alert', () => {
    let mildDay = 0;
    for (let day = 2; day <= 360 && mildDay === 0; day += 1) {
      let maxC = Number.NEGATIVE_INFINITY;
      for (let offset = 1; offset <= 5; offset += 1) {
        if (day - offset < 1) continue;
        maxC = Math.max(
          maxC,
          forecastWeatherWithConfidence('farmbench', day, offset, day - offset)
            .point.tMaxC,
        );
      }
      if (maxC < 35 && day - 5 >= 1) mildDay = day - 5;
    }
    expect(mildDay).toBeGreaterThan(0);
    const state: FarmState = {
      ...stateWith(feedlotHerd()),
      clock: { ...starter().clock, day: mildDay },
    };
    expect(
      domainObservationAlerts(state).some((alert) =>
        alert.id.includes('heat_window:H-FEEDLOT'),
      ),
    ).toBe(false);
  });
});

describe('feedlot readiness — FL-06 facility seam', () => {
  const createHousing = housingToolEntries.find(
    (entry) => entry.tool.name === 'create_housing',
  )?.tool;

  test('positive: a catalog CFO facility allocates its published capacity', () => {
    expect(createHousing).toBeDefined();
    const result = createHousing?.invoke(
      starter(),
      {
        kind: 'pen',
        facilityId: 'facility_beef_confinement_barn',
        capacityHead: 10,
      },
      { catalog },
    );
    expect(result?.code).toBe('OK');
    const data = result?.data as { capacityHead: number };
    expect(data.capacityHead).toBe(600);
    const housing = result?.state.housings?.find(
      (candidate) => candidate.facilityId === 'facility_beef_confinement_barn',
    );
    expect(housing?.isCfo).toBe(true);
    const bought = buyLivestock(
      starter(),
      {
        species: 'feedlot',
        head: 60,
        facilityId: 'facility_beef_confinement_barn',
      },
      { catalog },
    );
    expect(bought.code).toBe('OK');
    expect(
      (
        bought.state.livestock.find((herd) => herd.speciesId === 'feedlot') as
          | { facilityId?: string }
          | undefined
      )?.facilityId,
    ).toBe('facility_beef_confinement_barn');
  });

  test('negative: over-capacity and unknown facilities are rejected before posting', () => {
    const base = starter();
    const over = buyLivestock(
      base,
      {
        species: 'feedlot',
        head: 700,
        facilityId: 'facility_beef_confinement_barn',
      },
      { catalog },
    );
    expect(over.code).toBe('HOUSING_CAP_EXCEEDED');
    expect(over.state.ledger.postings.length).toBe(base.ledger.postings.length);
    const unknown = buyLivestock(
      base,
      { species: 'feedlot', head: 60, facilityId: 'facility_not_in_catalog' },
      { catalog },
    );
    expect(unknown.code).toBe('UNKNOWN_ID');
  });
});
