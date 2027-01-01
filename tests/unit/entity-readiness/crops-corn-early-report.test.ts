/** Regressions for the corn-early entity-readiness findings F-01..F-09. */
import { beforeAll, describe, expect, test } from 'bun:test';
import {
  provenanceConfidenceFor,
  provenanceGaps,
} from '../../../src/farmbench/catalog/economics.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { RMA_CROP_PROFILES } from '../../../src/farmbench/engine/calibrated-finance.ts';
import {
  clampVarietyGddTarget,
  resolveVarietyTraits,
} from '../../../src/farmbench/engine/crop-completion.ts';
import {
  unharvestedCarryoverFitnessFactor,
  unharvestedHistoryMarkerForCrop,
  unharvestedHistoryMarkers,
  withFieldHistory,
  withUnharvestedCarryoverMarker,
} from '../../../src/farmbench/engine/field-history.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  calibratedPlantingYieldFactor,
  FINAL_PLANTING_VOID_FACTOR,
  finalPlantingCoverage,
  finalPlantingDayForCrop,
  hasReplantTriggerForCrop,
  replantTargetForCrop,
  replantTriggered,
} from '../../../src/farmbench/engine/timing-curves.ts';
import {
  canonicalVarietiesForCrop,
  varietiesForCrop,
} from '../../../src/farmbench/engine/varieties.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#crops-corn-early-report]]
type Catalog = Awaited<ReturnType<typeof loadCatalogBundle>>;
let catalog: Catalog | undefined;
beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function fixture(): Catalog {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry;
}

function withStand(
  state: FarmState,
  cropId: string,
  emergedPlantsPerAcre: number,
  plantingDay = 45,
): { state: FarmState; field: FarmState['fields'][number] } {
  const base = state.fields[0];
  if (base === undefined) throw new Error('no field');
  const field = {
    ...base,
    cropStand: {
      ...createCropStand({
        cropId,
        baseTempC: 10,
        upperTempC: 30,
        gddTarget: 1250,
        plantingDay,
        plantingYear: state.clock.yearIndex,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 195,
        yieldUnit: 'bu',
        targetPlantsPerAcre: 32_000,
      }),
      emergedPlantsPerAcre,
    },
  };
  return {
    state: { ...state, fields: [field, ...state.fields.slice(1)] },
    field,
  };
}

describe('F-01 corn_early replant trigger', () => {
  test('the thin-stand trigger, target and deadline mirror corn', () => {
    expect(hasReplantTriggerForCrop('corn_early')).toBe(true);
    expect(replantTargetForCrop('corn_early')).toBe(32_000);
    expect(replantTriggered('corn_early', 10_000, 110)).toBe(true);
    expect(replantTriggered('corn_early', 30_000, 110)).toBe(false);
    expect(replantTriggered('corn_early', 10_000, 146)).toBe(false);
  });

  test('get_replant_advice recommends a replant for a thin hybrid stand only', () => {
    const bundle = fixture();
    const thin = withStand(buildStartingState(bundle), 'corn_early', 10_000);
    const recommended = tool('get_replant_advice').invoke(
      thin.state,
      { fieldId: thin.field.id },
      { catalog: bundle, seed: 'corn-early-replant' },
    );
    expect(recommended.code).toBe('OK');
    expect(
      (recommended.data as { replantRecommended?: boolean }).replantRecommended,
    ).toBe(true);
    expect((recommended.data as { cropId?: string | null }).cropId).toBe(
      'corn_early',
    );

    const healthy = withStand(buildStartingState(bundle), 'corn_early', 31_000);
    const notRecommended = tool('get_replant_advice').invoke(
      healthy.state,
      { fieldId: healthy.field.id },
      { catalog: bundle, seed: 'corn-early-replant' },
    );
    expect(
      (notRecommended.data as { replantRecommended?: boolean })
        .replantRecommended,
    ).toBe(false);
  });
});

describe('F-02 corn_early unharvested carry-over marker', () => {
  test('a never-harvested hybrid writes its marker and prices the haircut', () => {
    expect(unharvestedHistoryMarkerForCrop('corn_early')).toBe(
      'unharvested_corn_early',
    );
    const field = withUnharvestedCarryoverMarker(
      {
        fieldHistory: [] as {
          cropId: string;
          yearIndex: number;
          yieldPerAcre?: number;
        }[],
      },
      'corn_early',
      0,
    );
    expect(field.fieldHistory).toEqual([
      { cropId: 'corn_early', yearIndex: 0 },
    ]);
    expect(unharvestedHistoryMarkers(field.fieldHistory, 1)).toContain(
      'unharvested_corn_early',
    );
    expect(
      unharvestedCarryoverFitnessFactor(field.fieldHistory, 'corn_early', 1),
    ).toBeLessThan(1);
  });

  test('a harvested hybrid season writes no marker and no haircut', () => {
    const field = withFieldHistory(
      {
        fieldHistory: [] as {
          cropId: string;
          yearIndex: number;
          yieldPerAcre?: number;
        }[],
      },
      'corn_early',
      0,
      190,
    );
    const replayed = withUnharvestedCarryoverMarker(field, 'corn_early', 0);
    expect(replayed).toBe(field);
    expect(unharvestedHistoryMarkers(field.fieldHistory, 1)).toEqual([]);
    expect(
      unharvestedCarryoverFitnessFactor(field.fieldHistory, 'corn_early', 1),
    ).toBe(1);
  });
});

describe('F-03 get_crop_guide publishes the inherited corn handling profile', () => {
  test('corn_early resolves the corn profile instead of null', () => {
    const bundle = fixture();
    const guide = tool('get_crop_guide').invoke(
      buildStartingState(bundle),
      { crop: 'corn_early' },
      { catalog: bundle },
    );
    const data = guide.data as {
      catalog: {
        handlingProfile: {
          crop_id: string;
          elevator_severe_moisture_pct?: number;
        } | null;
      };
      cropGuide: {
        safeStorageMoisturePct: number | null;
        testWeight: number | null;
      };
    };
    expect(data.catalog.handlingProfile?.crop_id).toBe('corn');
    expect(data.cropGuide.safeStorageMoisturePct).toBe(15);
    expect(data.cropGuide.testWeight).toBe(56);
    expect(data.catalog.handlingProfile?.elevator_severe_moisture_pct).toBe(22);
  });

  test('full-season corn keeps its own profile and a non-grain profile stays visible', () => {
    const bundle = fixture();
    const corn = tool('get_crop_guide').invoke(
      buildStartingState(bundle),
      { crop: 'corn' },
      { catalog: bundle },
    );
    expect(
      (
        corn.data as {
          catalog: { handlingProfile?: { crop_id: string } | null };
        }
      ).catalog.handlingProfile?.crop_id,
    ).toBe('corn');
    const alfalfa = tool('get_crop_guide').invoke(
      buildStartingState(bundle),
      { crop: 'alfalfa' },
      { catalog: bundle },
    );
    expect(
      (
        alfalfa.data as {
          catalog: { handlingProfile?: { handling_class: string } | null };
        }
      ).catalog.handlingProfile?.handling_class,
    ).toBe('hay');
  });
});

describe('F-04 calibrated late-planting tiers are steeper than corn', () => {
  test('a day-145 hybrid planting scores below a day-145 corn planting', () => {
    expect(calibratedPlantingYieldFactor('corn_early', 145)).toBeLessThan(
      calibratedPlantingYieldFactor('corn', 145),
    );
    expect(calibratedPlantingYieldFactor('corn_early', 141)).toBeLessThan(
      calibratedPlantingYieldFactor('corn', 141),
    );
  });

  test('both optimum windows still score 1', () => {
    expect(calibratedPlantingYieldFactor('corn_early', 110)).toBe(1);
    expect(calibratedPlantingYieldFactor('corn_early', 125)).toBe(1);
    expect(calibratedPlantingYieldFactor('corn', 121)).toBe(1);
  });
});

describe('F-05 RMA final-planting authority is the published profile', () => {
  test('coverage voids after the day-155 deadline', () => {
    expect(RMA_CROP_PROFILES.corn_early.finalPlantingDay).toBe(155);
    expect(finalPlantingDayForCrop('corn_early')).toBe(155);
    expect(finalPlantingCoverage('corn_early', 155)).toBe('covered');
    expect(finalPlantingCoverage('corn_early', 156)).toBe('void_uninsured');
    expect(FINAL_PLANTING_VOID_FACTOR).toBeLessThan(1);
  });

  test('a day-140 planting stays covered', () => {
    expect(finalPlantingCoverage('corn_early', 140)).toBe('covered');
    expect(finalPlantingDayForCrop('corn')).toBe(151);
  });
});

describe('F-06 provenance confidence is resolved, never assumed high', () => {
  test('a provisional corn_early field reports low and is listed as a gap', () => {
    const bundle = fixture();
    const definition = bundle.crops.crops.find(
      (crop) => crop.id === 'corn_early',
    );
    if (definition === undefined) throw new Error('missing corn_early row');
    expect(provenanceConfidenceFor(definition, 'yield')).toBe('low');
    expect(provenanceGaps(definition).map((gap) => gap.field)).toContain(
      'yield',
    );
    const guide = tool('get_crop_guide').invoke(
      buildStartingState(bundle),
      { crop: 'corn_early' },
      { catalog: bundle },
    );
    const gaps = (guide.data as { provenanceGaps: { field: string }[] })
      .provenanceGaps;
    expect(gaps.map((gap) => gap.field)).toContain('yield');
  });

  test('a sourced field reports its confidence and an unresolvable one reads low', () => {
    const bundle = fixture();
    const definition = bundle.crops.crops.find(
      (crop) => crop.id === 'corn_early',
    );
    if (definition === undefined) throw new Error('missing corn_early row');
    const sourced = {
      ...definition,
      provenance: {
        ...definition.provenance,
        yield: { source: 'usda_nass' as const, confidence: 'medium' as const },
      },
    };
    expect(provenanceConfidenceFor(sourced, 'yield')).toBe('medium');
    const unresolved = {
      ...definition,
      provenance: {} as typeof definition.provenance,
    };
    expect(provenanceConfidenceFor(unresolved, 'yield')).toBe('low');
  });
});

describe('F-07 disease resistance ordering is consistent across sources', () => {
  test('the early hybrid stays weaker than the full-season comparison', () => {
    const early = resolveVarietyTraits('corn_early_95rm', 'corn_early');
    const full = resolveVarietyTraits('corn-95rm', 'corn');
    expect(early?.diseaseResistance).toBeCloseTo(0.55, 6);
    expect(full?.diseaseResistance).toBeCloseTo(0.6, 6);
    expect(early?.diseaseResistance ?? 1).toBeLessThan(
      full?.diseaseResistance ?? 0,
    );
  });

  test('the catalog rows agree and an unknown variety still resolves undefined', () => {
    const bundle = fixture();
    const early = bundle.varieties.varieties.find(
      (variety) => variety.id === 'corn_early_95rm',
    );
    const full = bundle.varieties.varieties.find(
      (variety) => variety.id === 'corn_full_110rm',
    );
    expect(early?.disease_resistance_pct).toBe(55);
    expect(full?.disease_resistance_pct).toBe(60);
    expect(
      (early?.disease_resistance_pct ?? 100) <
        (full?.disease_resistance_pct ?? 0),
    ).toBe(true);
    expect(resolveVarietyTraits('not-a-variety', 'corn_early')).toBeUndefined();
  });
});

describe('F-08 the -8-day maturity is claimed by selecting the variety', () => {
  test('the early SKU publishes 1,150 GDD inside the catalog clamp band', () => {
    const early = varietiesForCrop('corn_early').find(
      (variety) => variety.id === 'corn_early_95rm',
    );
    expect(early?.gddToMaturity).toBe(1150);
    expect(clampVarietyGddTarget(early?.gddToMaturity, 1250)).toBe(1150);
    expect(clampVarietyGddTarget(undefined, 1250)).toBe(1250);
  });

  test('the guide publishes the variety GDD delta next to the crop target', () => {
    const bundle = fixture();
    const definition = bundle.crops.crops.find(
      (crop) => crop.id === 'corn_early',
    );
    if (definition === undefined) throw new Error('missing corn_early row');
    expect(definition.gdd.to_maturity_c_days).toBe(1250);
    const varieties = canonicalVarietiesForCrop({
      cropId: 'corn_early',
      cropGddToMaturity: definition.gdd.to_maturity_c_days,
      catalog: bundle.varieties,
    });
    const early = varieties.find((variety) => variety.id === 'corn_early_95rm');
    expect(early?.gddToMaturity).toBe(1150);
  });
});
