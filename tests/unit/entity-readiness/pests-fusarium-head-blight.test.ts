/** Entity-readiness implementation regressions for fusarium_head_blight. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CROP_PROTECTION_LABELS,
  CROP_STAGE_LADDER,
  checkApplicationLabel,
  pollinatorAllowed,
  protectionProductLabel,
} from '../../../src/farmbench/engine/application-constraints.ts';
import { beneficialTargetsCrop } from '../../../src/farmbench/engine/beneficials.ts';
import { fungicideHeadSprayRetention } from '../../../src/farmbench/engine/crop-completion-harvest.ts';
import { fusariumTimingAdjustment } from '../../../src/farmbench/engine/crop-quality.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  CROP_SPRAY_WINDOWS,
  cropSprayWindowAlert,
  PEST_PROFILES,
  pestLossBand,
  profileForCropState,
} from '../../../src/farmbench/engine/pests.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#disease-timing economics and bee hazard]]
const catalog = await loadCatalogBundle();

function wheatStand(extra: Record<string, unknown> = {}) {
  return {
    ...createCropStand({
      cropId: 'winter_wheat',
      baseTempC: 0,
      gddTarget: 1650,
      plantingDay: 100,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 80,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 600,
        harvestCostCentsPerUnit: 92,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature' as const,
    gddAccrued: 1650,
    ...extra,
  };
}

function stateWithStand(stand: ReturnType<typeof wheatStand>): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starter field');
  return {
    ...base,
    fields: [{ ...field, cropStand: stand as never }, ...base.fields.slice(1)],
  } as FarmState;
}

describe('F-06 profile identity, host and stage gating', () => {
  test('profile carries the audited numbers and only the small-grain hosts', () => {
    const profile = PEST_PROFILES['fusarium_head_blight'];
    expect(profile?.kind).toBe('disease');
    expect(profile?.cropIds).toEqual(
      expect.arrayContaining(['winter_wheat', 'barley']),
    );
    expect(profile?.baseTempC).toBe(5);
    expect(profile?.upperTempC).toBe(30);
    expect(profile?.degreeDayThreshold).toBe(400);
    expect(profile?.leafWetnessThresholdHours).toBe(15);
    expect(profile?.actionThreshold).toBe(0.16);
    expect(profile?.treatmentCostCentsPerAcre).toBe(2400);
    expect(profile?.treatmentEfficacy).toBe(0.6);
    expect(profile?.maxYieldLossPct).toBe(0.3);
    expect(profile?.susceptibleStages).toEqual(['flowering']);
  });

  test('flowering selects the profile; other stages and other crops do not', () => {
    const components = { weeds: 0, insects: 0, disease: 0.2 } as const;
    expect(
      profileForCropState('winter_wheat', components, { stage: 'flowering' })
        ?.id,
    ).toBe('fusarium_head_blight');
    expect(
      profileForCropState('barley', components, { stage: 'flowering' })?.id,
    ).toBe('fusarium_head_blight');
    expect(
      profileForCropState('winter_wheat', components, { stage: 'vegetative' }),
    ).toBeUndefined();
    expect(
      profileForCropState('corn', components, { stage: 'flowering' })?.id,
    ).not.toBe('fusarium_head_blight');
  });
});

describe('F-02 winter-wheat crop-bound spray window', () => {
  test('the wheat rule opens a head-blight window with a spray_field deadline', () => {
    expect(CROP_SPRAY_WINDOWS['winter_wheat']?.profileId).toBe(
      'fusarium_head_blight',
    );
    const alert = cropSprayWindowAlert({
      cropId: 'winter_wheat',
      fieldId: 'F-1',
      floweringDay: 120,
      currentDay: 118,
      pressure: 0.2,
    });
    expect(alert).not.toBeNull();
    expect(alert?.enablingTool).toBe('spray_field');
    expect(alert?.deadlineDay).toBe(127);
  });

  test('outside the -7/+7 day window there is no alert', () => {
    expect(
      cropSprayWindowAlert({
        cropId: 'winter_wheat',
        fieldId: 'F-1',
        floweringDay: 120,
        currentDay: 60,
        pressure: 0.2,
      }),
    ).toBeNull();
  });
});

describe('F-03 settlement loss band matches the profile band', () => {
  test('pressure 0.5 settles the same loss share pestLossBand publishes', () => {
    const profile = PEST_PROFILES['fusarium_head_blight'];
    if (profile === undefined) throw new Error('missing fusarium profile');
    const band = pestLossBand({
      profile,
      cropValueCentsPerAcre: 100_000,
      pressure: 0.5,
    });
    expect(band.untreatedLossPct).toBeCloseTo(0.15, 6);
    const timing = fusariumTimingAdjustment({
      cropId: 'winter_wheat',
      sprayedAtHead: false,
      diseasePressure: 0.5,
    });
    expect(timing.valueFactor).toBeCloseTo(1 - band.untreatedLossPct, 6);
    expect(timing.grade).toBe('sample');
  });

  test('a head spray keeps only the untreated remainder at the profile efficacy', () => {
    const timing = fusariumTimingAdjustment({
      cropId: 'barley',
      sprayedAtHead: true,
      diseasePressure: 0.5,
    });
    expect(timing.valueFactor).toBeCloseTo(1 - 0.15 * 0.4, 6);
    expect(timing.grade).toBe('US No. 1');
  });

  test('zero pressure settles no loss and no grade change', () => {
    const clean = fusariumTimingAdjustment({
      cropId: 'winter_wheat',
      sprayedAtHead: false,
      diseasePressure: 0,
    });
    expect(clean.valueFactor).toBe(1);
    expect(clean.grade).toBeNull();
  });
});

describe('F-04 harvest explain prices the fusarium settlement helper', () => {
  test('a wet wheat stand explains the head-blight haircut with its source', () => {
    const observation = buildObservation(
      stateWithStand(
        wheatStand({ infectionPressure: 0.6, leafWetnessHours: 15 }),
      ),
      {},
    );
    const explain = (
      observation.fields[0] as
        | {
            explain?: {
              yieldLimiters?: readonly {
                factor: string;
                magnitudePct: number;
                source: string;
              }[];
            };
          }
        | undefined
    )?.explain;
    const limiter = explain?.yieldLimiters?.find(
      (row) => row.factor === 'fusarium-head-blight',
    );
    expect(limiter?.source).toBe('crop-quality.ts#fusariumTimingAdjustment');
    expect(limiter?.magnitudePct).toBe(18);
  });

  test('a clean wheat stand has no fusarium settlement limiter', () => {
    const observation = buildObservation(
      stateWithStand(wheatStand({ infectionPressure: 0, leafWetnessHours: 0 })),
      {},
    );
    const explain = (
      observation.fields[0] as
        | {
            explain?: {
              yieldLimiters?: readonly { factor: string }[];
            };
          }
        | undefined
    )?.explain;
    expect(
      explain?.yieldLimiters?.some(
        (row) => row.factor === 'fusarium-head-blight',
      ),
    ).toBe(false);
  });
});

describe('F-05 flowering label gate is crop-scoped to bee-attractive blooms', () => {
  const label = (() => {
    const raw = CROP_PROTECTION_LABELS['fungicide-generic'];
    if (raw === undefined) throw new Error('missing fungicide label');
    return protectionProductLabel('fungicide-generic', raw);
  })();
  const conditions = {
    windMph: 2,
    hoursSinceRain: 24,
    temperatureF: 65,
    day: 120,
    cropStage: 'flowering',
    stageLadder: CROP_STAGE_LADDER,
    cropId: 'winter_wheat',
    bloomActive: true,
    coloniesForaging: true,
    rateLbPerAcre: 1,
    distanceToSensitiveM: 100,
  } as const;

  test('a wind-pollinated small grain at flowering is not POLLINATOR-refused', () => {
    expect(pollinatorAllowed(label, conditions)).toBe(true);
    const check = checkApplicationLabel(label, conditions);
    expect(check.reason).not.toBe('POLLINATOR');
  });

  test('a bee-attractive crop at flowering still reports POLLINATOR', () => {
    const beeCrop = { ...conditions, cropId: 'canola' };
    expect(pollinatorAllowed(label, beeCrop)).toBe(false);
    expect(checkApplicationLabel(label, beeCrop).reason).toBe('POLLINATOR');
  });
});

describe('F-07 invariant bounds for the persisted infection telemetry', () => {
  test('infectionPressure above 1 is rejected', () => {
    expect(() =>
      assertStateInvariants(
        stateWithStand(wheatStand({ infectionPressure: 1.5 })),
      ),
    ).toThrow();
  });

  test('leafWetnessHours above 24 is rejected', () => {
    expect(() =>
      assertStateInvariants(
        stateWithStand(wheatStand({ leafWetnessHours: 30 })),
      ),
    ).toThrow();
  });

  test('a bounded stand passes', () => {
    expect(() =>
      assertStateInvariants(
        stateWithStand(
          wheatStand({ infectionPressure: 0.5, leafWetnessHours: 12 }),
        ),
      ),
    ).not.toThrow();
  });
});

describe('F-08 no beneficial targets the fungal head-blight profile', () => {
  test('release targeting is refused for every published beneficial on wheat', () => {
    expect(beneficialTargetsCrop('lady_beetle', 'winter_wheat')).toBe(false);
    expect(beneficialTargetsCrop('lacewing', 'winter_wheat')).toBe(false);
    expect(beneficialTargetsCrop('parasitic_wasp', 'winter_wheat')).toBe(false);
  });
});

describe('F-09 post-application rain reaches the head-spray credit', () => {
  test('the head-spray retention helpers keep only the spray quality that survived', () => {
    const retention = fungicideHeadSprayRetention({
      sprays: [
        {
          productId: 'fungicide-generic',
          growthStageAtApplication: 'flowering',
          completedOrdinal: 120,
          applicationQualityFactor: 0.65,
        },
      ],
      headingOrdinal: 120,
    });
    expect(retention).toBe(0.65);
  });

  test('a washed head spray settles below a dry head spray at the same pressure', () => {
    const dry = fusariumTimingAdjustment({
      cropId: 'winter_wheat',
      sprayedAtHead: true,
      diseasePressure: 0.6,
      headSprayRetention: 1,
    });
    const washed = fusariumTimingAdjustment({
      cropId: 'winter_wheat',
      sprayedAtHead: true,
      diseasePressure: 0.6,
      headSprayRetention: 0.65,
    });
    expect(washed.valueFactor).toBeLessThan(dry.valueFactor);
  });
});
