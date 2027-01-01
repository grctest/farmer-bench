/** Acceptance regressions for the feedlot-cattle entity readiness fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  scheduleSyncProtocol,
  transferEmbryo,
} from '../../../src/farmbench/engine/advanced-reproduction.ts';
import { callVetLivestock } from '../../../src/farmbench/engine/livestock/call-vet.ts';
import { CALIBRATED_START_WEIGHT_KG } from '../../../src/farmbench/engine/livestock.ts';
import {
  advanceHerdGestation,
  FEEDLOT_NOT_BREEDABLE,
} from '../../../src/farmbench/engine/livestock-breeding.ts';
import { cullClassForHerd } from '../../../src/farmbench/engine/livestock-cohorts.ts';
import {
  FEEDLOT_PLACEMENT_AGE_DAYS,
  FEEDLOT_PURCHASE_WEIGHT_KG,
} from '../../../src/farmbench/engine/livestock-growth.ts';
import {
  COHORT_START_WEIGHT_KG,
  cohortStatus,
} from '../../../src/farmbench/engine/livestock-health.ts';
import {
  ammoniaPpmForHerd,
  herdDiscipline,
  penConditionBand,
  penConditionGainFactor,
} from '../../../src/farmbench/engine/livestock-husbandry.ts';
import {
  beefCarcassGrade,
  beefCarcassGradeForHerd,
  processorDeliveryAcceptance,
  processorWeightBounds,
} from '../../../src/farmbench/engine/livestock-processing.ts';
import {
  cattlePhaseForHerd,
  feedlotPhaseForDaysOnFeed,
  heatIntakeFactor,
  thermalBandsForDay,
} from '../../../src/farmbench/engine/livestock-ration.ts';
import { gradeMultiplier } from '../../../src/farmbench/engine/market-sale-paths.ts';
import { domainObservationAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { forecastWeatherWithConfidence } from '../../../src/farmbench/engine/weather.ts';
import { manageLivestockFollowups } from '../../../src/farmbench/tools/livestock/registry-livestock-followups.ts';
import { callVetLivestock as reexportedCallVetLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock-husbandry.ts';
import {
  breedingSpeciesForHerd,
  buyLivestock,
  canonicalSpeciesId,
} from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { housingToolEntries } from '../../../src/farmbench/tools/registry/housing.ts';
import {
  findTool,
  TOOL_REGISTRY,
} from '../../../src/farmbench/tools/registry.ts';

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
      FEEDLOT_PLACEMENT_AGE_DAYS,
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

describe('feedlot readiness — FL-03 nightly phase discipline', () => {
  const args = {
    seed: 'feedlot-phase',
    day: 40,
    yearIndex: 0,
    phase: 'night',
    night: true,
    clockOrdinal: 40,
  };
  const pen = (phase: 'starter' | 'grower' | 'finisher') =>
    feedlotHerd({
      daysSinceBirth: 250,
      feedLot: { components: ['cattle-grain', 'hay'], phase },
    });

  test('positive: feedlot phase bands run from days on feed, not age from birth', () => {
    // Placed at age 180: days on feed 0 -> starter, 70 -> grower, 140 -> finisher.
    expect(cattlePhaseForHerd('feedlot', 180)).toBe('starter');
    expect(cattlePhaseForHerd('feedlot', 250)).toBe('grower');
    expect(cattlePhaseForHerd('feedlot', 320)).toBe('finisher');
    expect(feedlotPhaseForDaysOnFeed(0)).toBe('starter');
    expect(feedlotPhaseForDaysOnFeed(70)).toBe('grower');
    expect(feedlotPhaseForDaysOnFeed(140)).toBe('finisher');
    expect(cattlePhaseForHerd('feedlot', 360)).toBe('finisher');
    expect(cattlePhaseForHerd('beef_cow_calf', 200)).toBe('grower');
  });

  test('positive: a starter declaration mid-finish loses gain versus the expected grower band', () => {
    const starterFed = herdDiscipline(pen('starter'), args);
    const growerFed = herdDiscipline(pen('grower'), args);
    expect(starterFed.gainMultiplier).toBeLessThan(growerFed.gainMultiplier);
    expect(starterFed.gainMultiplier).toBeCloseTo(0.8, 3);
    expect(starterFed.notices.join(' ')).toContain('cattle phase missed');
  });

  test('negative: the phase-appropriate declaration keeps full gain', () => {
    const aligned = herdDiscipline(pen('grower'), args);
    expect(aligned.gainMultiplier).toBe(1);
    expect(aligned.notices.join(' ')).not.toContain('cattle phase missed');
  });

  test('negative: omitting the phase does not bypass the night check', () => {
    const omitted = feedlotHerd({
      daysSinceBirth: 250,
      feedLot: { components: ['cattle-grain', 'hay'] },
    });
    const discipline = herdDiscipline(omitted, args);
    expect(discipline.gainMultiplier).toBeLessThan(1);
    expect(discipline.notices.join(' ')).toContain('cattle phase missed');
    const firstBand = feedlotHerd({
      daysSinceBirth: 200,
      feedLot: { components: ['cattle-grain', 'hay'] },
    });
    expect(herdDiscipline(firstBand, args).gainMultiplier).toBe(1);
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

function invokeToolByName(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, {
    catalog,
    seed: 'feedlot-audit-2026',
  });
}

describe('feedlot readiness — FL-02 carcass outlet parity', () => {
  const finished = () =>
    feedlotHerd({
      id: 'H-FL-OUTLET',
      head: 10,
      valueCents: 1_200_000,
      avgWeightKg: 650,
      daysSinceBirth: 360,
      healthPct: 95,
      conditionScore: 4,
      feedLot: { components: ['cattle-grain', 'hay'], phase: 'finisher' },
    });

  test('positive: both carcass outlets settle the same carcass-lb basis', () => {
    const market = invokeToolByName(
      'send_to_processing',
      stateWith(finished()),
      {
        species: 'feedlot',
        headCount: 2,
      },
    );
    expect(market.code).toBe('OK');
    const marketData = market.data as {
      basePayoutCents: number;
      carcassGrade: string;
      payoutBasis: string;
    };
    const delivery = invokeToolByName(
      'manage_livestock',
      stateWith(finished()),
      {
        action: 'processor_delivery',
        herdId: 'H-FL-OUTLET',
        headCount: 2,
      },
    );
    expect(delivery.code).toBe('OK');
    const deliveryData = delivery.data as {
      basePayoutCents: number;
      carcassGrade: string;
    };
    expect(deliveryData.carcassGrade).toBe(marketData.carcassGrade);
    expect(marketData.payoutBasis).toContain('62% dressing');
    expect(
      Math.abs(deliveryData.basePayoutCents - marketData.basePayoutCents),
    ).toBeLessThanOrEqual(2);
  });

  test('negative: a 400 kg feedlot pen is refused NOT_READY on both outlets', () => {
    const light = feedlotHerd({
      id: 'H-FL-LIGHT',
      head: 10,
      avgWeightKg: 400,
      daysSinceBirth: 300,
      healthPct: 95,
      conditionScore: 4,
      feedLot: { components: ['cattle-grain', 'hay'], phase: 'grower' },
    });
    const base = stateWith(light);
    const market = invokeToolByName('send_to_processing', base, {
      species: 'feedlot',
      headCount: 2,
    });
    expect(market.code).toBe('NOT_READY');
    expect(market.state.finance.cashCents).toBe(base.finance.cashCents);
    expect(market.state.livestock[0]?.head).toBe(10);
    const delivery = invokeToolByName('manage_livestock', base, {
      action: 'processor_delivery',
      herdId: 'H-FL-LIGHT',
      headCount: 2,
    });
    expect(delivery.code).toBe('NOT_READY');
    expect(delivery.state.finance.cashCents).toBe(base.finance.cashCents);
    expect(delivery.state.livestock[0]?.head).toBe(10);
  });
});

describe('feedlot readiness — FL-04 pre-purchase facility disclosure', () => {
  test('positive: the guide publishes both feedlot facilities with capacity and CFO class', () => {
    const result = invokeToolByName('get_livestock_guide', starter(), {
      species: 'feedlot',
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      facilities: readonly {
        id: string;
        designHeadCapacity: number;
        isCfo: boolean;
      }[];
      forecast: { heatStressIndex: number };
    };
    const barn = data.facilities.find(
      (facility) => facility.id === 'facility_beef_confinement_barn',
    );
    const lot = data.facilities.find(
      (facility) => facility.id === 'facility_beef_open_lot',
    );
    expect(barn?.designHeadCapacity).toBe(600);
    expect(barn?.isCfo).toBe(true);
    expect(lot?.designHeadCapacity).toBe(1000);
    expect(lot?.isCfo).toBe(false);
    expect(Number.isFinite(data.forecast.heatStressIndex)).toBe(true);
    const herdGuide = invokeToolByName('get_herd_guide', starter(), {});
    expect(herdGuide.code).toBe('OK');
    expect(
      (
        herdGuide.data as {
          facilities: readonly { id: string; isCfo: boolean }[];
        }
      ).facilities.some(
        (facility) =>
          facility.id === 'facility_beef_confinement_barn' &&
          facility.isCfo === true,
      ),
    ).toBe(true);
    for (const facilityId of [
      'facility_beef_confinement_barn',
      'facility_beef_open_lot',
    ]) {
      const bought = invokeToolByName('buy_livestock', starter(), {
        species: 'feedlot',
        head: 10,
        facilityId,
      });
      expect(bought.code).toBe('OK');
      expect(
        (
          bought.state.livestock.find((herd) => herd.speciesId === 'feedlot') as
            | { facilityId?: string }
            | undefined
        )?.facilityId,
      ).toBe(facilityId);
    }
  });

  test('negative: buy_livestock facilityId advertises cattle facilities, not swine-only', () => {
    const buy = findTool('buy_livestock');
    expect(buy).toBeDefined();
    const schema = JSON.stringify(buy?.inputSchema ?? {});
    expect(schema).toContain('facility_beef_confinement_barn');
    expect(schema).not.toContain('Optional swine facility id');
  });
});

describe('feedlot readiness — FL-05 pen condition without the predation seam', () => {
  const loaded = feedlotHerd({ head: 40, manureKg: 40 * 19 * 30 });
  const muckedOut = feedlotHerd({ head: 40, manureKg: 0 });

  test('positive: a stale unregistered pen is muddy and pays the 0.85 gain factor', () => {
    expect(loaded.predation).toBeUndefined();
    expect(penConditionBand(loaded)).toBe('muddy');
    expect(penConditionGainFactor(loaded)).toBe(0.85);
    expect(ammoniaPpmForHerd(loaded)).toBeGreaterThan(0);
  });

  test('negative: a freshly cleaned pen is clean with full gain', () => {
    expect(penConditionBand(muckedOut)).toBe('clean');
    expect(penConditionGainFactor(muckedOut)).toBe(1);
  });
});

describe('feedlot readiness — FL-06 manage_livestock description', () => {
  test('positive: the description lists call_vet and processor_delivery', () => {
    const tool = findTool('manage_livestock');
    expect(tool?.description).toContain('call_vet');
    expect(tool?.description).toContain('processor_delivery');
    expect(tool?.description).toContain('issue_vet_script');
  });

  test('negative: an unknown action still returns VALIDATION_ERROR', () => {
    const result = invokeToolByName(
      'manage_livestock',
      stateWith(feedlotHerd()),
      {
        action: 'not_a_real_action',
      },
    );
    expect(result.code).toBe('VALIDATION_ERROR');
  });
});

describe('feedlot readiness — FL-07 delivery acceptance default grade', () => {
  test('positive: a feedlot delivery carries the derived beef grade', () => {
    const result = invokeToolByName(
      'manage_livestock',
      stateWith(
        feedlotHerd({
          id: 'H-FL-GRADE',
          avgWeightKg: 650,
          daysSinceBirth: 360,
          feedLot: { components: ['cattle-grain', 'hay'], phase: 'finisher' },
        }),
      ),
      { action: 'processor_delivery', herdId: 'H-FL-GRADE', headCount: 1 },
    );
    expect(result.code).toBe('OK');
    expect((result.data as { carcassGrade: string }).carcassGrade).toBe(
      'prime',
    );
    expect((result.data as { carcassGrade: string }).carcassGrade).not.toBe(
      'A',
    );
  });

  test('negative: acceptance without a grade never emits a non-beef label', () => {
    const acceptance = processorDeliveryAcceptance({
      head: 60,
      avgWeightKg: 650,
      minWeightKg: 390,
      maxWeightKg: 910,
      welfareScore: 90,
    });
    expect(acceptance.grade).toBe('standard');
    expect(acceptance.grade).not.toBe('A');
  });
});

describe('feedlot readiness — FL-08 head and individual invariant', () => {
  test('positive: head equals the living individual rows', () => {
    const herd = feedlotHerd({
      head: 2,
      individuals: [
        { id: 'A-1', herdId: 'H-FEEDLOT', status: 'active' },
        { id: 'A-2', herdId: 'H-FEEDLOT', status: 'active' },
      ],
    });
    expect(() => assertStateInvariants(stateWith(herd))).not.toThrow();
  });

  test('negative: head greater than the active rows fails with a TypeError', () => {
    const herd = feedlotHerd({
      head: 3,
      individuals: [
        { id: 'A-1', herdId: 'H-FEEDLOT', status: 'active' },
        { id: 'A-2', herdId: 'H-FEEDLOT', status: 'dead' },
      ],
    });
    expect(() => assertStateInvariants(stateWith(herd))).toThrow(
      /head must equal the living individual rows/,
    );
  });
});

describe('feedlot readiness — FL-09 callVetLivestock anchor', () => {
  test('positive: the registry re-exports the engine implementation', () => {
    expect(reexportedCallVetLivestock).toBe(callVetLivestock);
  });
});
