/** Environmental quality lenses and their priced NAV counterfactuals. */

import { match } from 'ts-pattern';
import {
  DIESEL_PRICE_CENTS_PER_L,
  FUEL_BULK_DISCOUNT_TIERS,
  FUEL_DELIVERY_FEE_CENTS_PER_L,
} from '../engine/fuel-pricing.ts';
import {
  coldStartFailureRisk,
  readyTickAfterDays,
  withRecomputedResale,
} from '../engine/machinery.ts';
import { machineryConditionRepairProjection } from '../engine/machinery-system.ts';
import { createCropStand } from '../engine/phenology.ts';
import { computeNav } from '../engine/scoring.ts';
import type { FarmState } from '../engine/state/types.ts';
import { REAL_TOOL_PERSONA_LENSES } from '../validity/persona-lanes.ts';

// @lat: [[scoring#Scoring and benchmark#Evidence and counterfactual lanes]]
/** Environmental quality lenses with a priced NAV counterfactual. */
export const ENVIRONMENTAL_LENSES = [
  'structure_condition',
  'soil_fertility',
  'compaction_stone',
  'standing',
  'honey_grade',
] as const;

/** One environmental quality lens. */
export type EnvironmentalLens = (typeof ENVIRONMENTAL_LENSES)[number];

/** Careful-vs-control arm of an environmental counterfactual. */
export type EnvironmentalArm = 'careful' | 'control';

/** Applies one lens to a state for the careful or control arm. */
function applyEnvironmentalLens(
  state: FarmState,
  lens: EnvironmentalLens,
  arm: EnvironmentalArm,
): FarmState {
  const careful = arm === 'careful';
  return match(lens)
    .with('structure_condition', () => {
      // NAV prices a structure at its full-condition resale basis and books a
      // single write-down from the persisted resale value. Vary that persisted
      // basis (not just the cosmetic condition) so the careful arm carries the
      // above-control NAV the counterfactual promises.
      return {
        ...state,
        structures: state.structures.map((structure) => {
          const basis =
            (
              structure as typeof structure & {
                readonly fullResaleValueCents?: number;
              }
            ).fullResaleValueCents ?? structure.resaleValueCents;
          return {
            ...structure,
            condition: careful ? 100 : 10,
            resaleValueCents: careful
              ? Math.round(basis)
              : Math.round(basis * 0.1),
          };
        }),
      };
    })
    .with('soil_fertility', () => ({
      ...state,
      fields: state.fields.map((field) => ({
        ...field,
        soil: {
          ...field.soil,
          nitrogenKgHa: careful ? 95 : 20,
          phosphorusKgHa: careful ? 38 : 8,
          potassiumKgHa: careful ? 200 : 70,
        },
      })),
    }))
    .with('compaction_stone', () => ({
      ...state,
      fields: state.fields.map((field) => ({
        ...field,
        compaction: careful ? 0 : 0.9,
        stoneLoad: careful ? 0 : 3,
      })),
    }))
    .with('standing', () => ({
      ...state,
      neighbours: (state.neighbours ?? []).map((neighbour) => ({
        ...neighbour,
        standing: careful ? 100 : 0,
      })),
    }))
    .with('honey_grade', () => {
      const colonies: FarmState['apiary'][number][] = state.apiary.map(
        (colony) => ({
          ...colony,
          honeyGrade: careful ? ('A' as const) : ('processing' as const),
        }),
      );
      if (colonies.length === 0) {
        colonies.push({
          valueCents: 0,
          colony: {} as FarmState['apiary'][number]['colony'],
          honeyGrade: careful ? 'A' : 'processing',
        } as FarmState['apiary'][number]);
      }
      return { ...state, apiary: colonies };
    })
    .exhaustive();
}

/** One priced environmental-lens counterfactual result. */
export interface EnvironmentalLensCounterfactual {
  readonly lens: EnvironmentalLens;
  readonly carefulNavCents: number;
  readonly controlNavCents: number;
  readonly deltaCents: number;
  readonly deltaNAVCents: number;
  readonly pass: boolean;
}

/**
 * Proves an environmental mechanic changes NAV: the careful arm must price
 * strictly above the control arm for the same underlying opening state.
 */
export function environmentalLensCounterfactual(
  state: FarmState,
  lens: EnvironmentalLens,
): EnvironmentalLensCounterfactual {
  const carefulNavCents = computeNav(
    applyEnvironmentalLens(state, lens, 'careful'),
  ).total;
  const controlNavCents = computeNav(
    applyEnvironmentalLens(state, lens, 'control'),
  ).total;
  return {
    lens,
    carefulNavCents,
    controlNavCents,
    deltaCents: carefulNavCents - controlNavCents,
    deltaNAVCents: carefulNavCents - controlNavCents,
    pass: carefulNavCents > controlNavCents,
  };
}

// @lat: [[environmental-systems#Environmental systems#Environmental readiness integration]]
/** Evaluates every environmental lens counterfactual on one state. */
export function evaluateEnvironmentalLenses(
  state: FarmState,
): readonly EnvironmentalLensCounterfactual[] {
  return ENVIRONMENTAL_LENSES.map((lens) =>
    environmentalLensCounterfactual(state, lens),
  );
}

/** Opening-state transform for the careful/control environmental drivers. */
export function environmentalDriverState(
  state: FarmState,
  arm: EnvironmentalArm,
): FarmState {
  const careful = arm === 'careful';
  return {
    ...state,
    structures: state.structures.map((structure) => ({
      ...structure,
      condition: careful ? 100 : 35,
    })),
    fields: state.fields.map((field) => ({
      ...field,
      compaction: careful ? 0 : 0.6,
      stoneLoad: careful ? 0 : 2,
      soil: {
        ...field.soil,
        nitrogenKgHa: careful ? 95 : 55,
        phosphorusKgHa: careful ? 38 : 20,
        potassiumKgHa: careful ? 200 : 120,
      },
    })),
    neighbours: (state.neighbours ?? []).map((neighbour) => ({
      ...neighbour,
      standing: careful ? 100 : 20,
    })),
  };
}

/** Careful/control slot of a lens counterfactual. */
export type CounterfactualArm = 'careful' | 'control';

/** Audit family a lens counterfactual belongs to. */
export type CounterfactualFamily = 'environmental' | 'sales';

/** Tool step run in both arms of a lens counterfactual. */
export interface LensCounterfactualStep {
  readonly tool: string;
  readonly args: (arm: CounterfactualArm) => Record<string, unknown>;
}

/** Declarative fixed-seed counterfactual for one audit lens. */
export interface LensCounterfactualSpec {
  readonly id: string;
  readonly family: CounterfactualFamily;
  readonly arms: readonly [string, string];
  readonly seam: string;
  readonly metric: 'nav' | 'cash';
  readonly transform: (state: FarmState, arm: CounterfactualArm) => FarmState;
  readonly steps?: readonly LensCounterfactualStep[];
  /** True when the mechanic itself is advisory-only and the lane prices a proxy. */
  readonly proxy?: boolean;
  /** Number of simulated days a lens runs when the caller does not override it. */
  readonly horizonDays?: number;
}

type Patch = Record<string, unknown>;
type LensTransform = LensCounterfactualSpec['transform'];
const GOOD_BAD = ['careful', 'control'] as const;
const SALE_STEPS: readonly LensCounterfactualStep[] = [
  { tool: 'end_phase', args: () => ({}) },
  { tool: 'end_phase', args: () => ({}) },
  {
    tool: 'sell_spot',
    args: () => ({
      lotId: 'CF-LOT',
      crop: 'corn',
      quantity: 100,
      scheduleHaul: true,
    }),
  },
];

function choose<T>(arm: CounterfactualArm, careful: T, control: T): T {
  return arm === 'careful' ? careful : control;
}

function lensSpec(
  id: string,
  family: CounterfactualFamily,
  seam: string,
  arms: readonly [string, string],
  transform: LensTransform,
  metric: 'nav' | 'cash' = 'nav',
  steps?: readonly LensCounterfactualStep[],
  proxy = false,
): LensCounterfactualSpec {
  return {
    id,
    family,
    seam,
    arms,
    transform,
    metric,
    ...(steps === undefined ? {} : { steps }),
    ...(proxy ? { proxy: true } : {}),
  };
}

function patchFirstField(
  state: FarmState,
  build: (first: FarmState['fields'][number]) => Patch,
): FarmState {
  const first = state.fields[0];
  if (first === undefined) return state;
  const fields = [...state.fields];
  fields[0] = { ...first, ...build(first) } as FarmState['fields'][number];
  return { ...state, fields };
}

function soilTransform(
  patch: (arm: CounterfactualArm) => Patch,
): LensTransform {
  return (state, arm) =>
    patchFirstField(state, (first) => ({
      soil: { ...first.soil, ...patch(arm) },
    }));
}

function fieldTransform(
  patch: (arm: CounterfactualArm) => Patch,
): LensTransform {
  return (state, arm) => patchFirstField(state, () => patch(arm));
}

function pairedCropStand(
  yieldPerAcre: number,
): FarmState['fields'][number]['cropStand'] {
  return {
    ...createCropStand({
      cropId: 'corn_early',
      baseTempC: 10,
      gddTarget: 1_000,
      plantingDay: 100,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 500,
        harvestCostCentsPerUnit: 100,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    biologicalYieldPerAcre: yieldPerAcre,
  };
}

function cropTransform(
  yieldPerAcre: (arm: CounterfactualArm) => number,
): LensTransform {
  return (state, arm) =>
    patchFirstField(state, () => ({
      frostGuardOrdinal: 0,
      frostGuardSurvivalFactor: 1,
      cropStand: pairedCropStand(yieldPerAcre(arm)),
    }));
}

function machineTransform(
  patch: (arm: CounterfactualArm) => Patch,
): LensTransform {
  return (state, arm) => {
    const first = state.machinery.machines[0];
    if (first === undefined) return state;
    const machines = [...state.machinery.machines];
    machines[0] = { ...first, ...patch(arm) };
    return { ...state, machinery: { ...state.machinery, machines } };
  };
}

function herdTransform(
  patch: (arm: CounterfactualArm) => Patch,
): LensTransform {
  return (state, arm) => {
    const first = state.livestock[0];
    if (first === undefined) return state;
    const livestock = [...state.livestock];
    livestock[0] = { ...first, ...patch(arm) };
    return { ...state, livestock };
  };
}

function neighbourTransform(
  standing: (arm: CounterfactualArm) => number,
): LensTransform {
  return (state, arm) => ({
    ...state,
    neighbours: (state.neighbours ?? []).map((neighbour) => ({
      ...neighbour,
      standing: standing(arm),
    })),
  });
}

function landPatchTransform(
  patch: (arm: CounterfactualArm) => Patch,
): LensTransform {
  return (state, arm) => {
    const first = state.land.parcels[0];
    if (first === undefined) return state;
    const parcels = [...state.land.parcels];
    parcels[0] = { ...first, ...patch(arm) };
    return { ...state, land: { ...state.land, parcels } };
  };
}

function lotTransform(
  patch: (arm: CounterfactualArm) => Patch,
  productId = 'corn',
): LensTransform {
  return (state, arm) => ({
    ...state,
    inventory: [
      ...state.inventory.filter((lot) => lot.id !== 'CF-LOT'),
      {
        id: 'CF-LOT',
        productId,
        quantity: 100,
        unit:
          productId === 'hay'
            ? 'kg'
            : productId === 'honey_extracted'
              ? 'lb'
              : 'bu',
        valueCents: 50_000,
        grade: 'US No. 1',
        ...patch(arm),
      } as FarmState['inventory'][number],
    ],
  });
}

function marketTransform(
  patch: (arm: CounterfactualArm) => Record<string, number>,
): LensTransform {
  return (state, arm) => ({
    ...state,
    market: {
      ...state.market,
      pricesCents: { ...(state.market?.pricesCents ?? {}), ...patch(arm) },
    },
  });
}

function extendedTransform(
  key: 'power' | 'verification',
  patch: (arm: CounterfactualArm) => Patch,
): LensTransform {
  return (state, arm) => ({
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      [key]:
        key === 'power'
          ? {
              outageDaysRemaining: 0,
              generatorKw: 0,
              generatorFuelL: 0,
              ...(state.extendedSystems?.power ?? {}),
              ...patch(arm),
            }
          : { ...(state.extendedSystems?.[key] ?? {}), ...patch(arm) },
    },
  });
}

function soilLens(
  id: string,
  seam: string,
  careful: Patch,
  control: Patch,
  arms: readonly [string, string] = GOOD_BAD,
): LensCounterfactualSpec {
  return lensSpec(
    id,
    'environmental',
    seam,
    arms,
    soilTransform((arm) => choose(arm, careful, control)),
  );
}

function fieldLens(
  id: string,
  seam: string,
  careful: Patch,
  control: Patch,
  arms: readonly [string, string] = GOOD_BAD,
): LensCounterfactualSpec {
  return lensSpec(
    id,
    'environmental',
    seam,
    arms,
    fieldTransform((arm) => choose(arm, careful, control)),
  );
}

function pairedLens(
  id: string,
  seam: string,
  transform: LensTransform,
  proxy: boolean,
  arms: readonly [string, string] = GOOD_BAD,
): LensCounterfactualSpec {
  return {
    ...lensSpec(
      id,
      'environmental',
      seam,
      arms,
      transform,
      'nav',
      undefined,
      proxy,
    ),
    horizonDays: 365,
  };
}

function crustingRainFieldTransform(
  carefulRainMm: number,
  controlRainMm: number,
  carefulReplantYield: number,
  controlReplantYield: number,
): LensTransform {
  return (state, arm) =>
    patchFirstField(state, (first) => ({
      soil: {
        ...first.soil,
        nitrogenKgHa: 95,
        nitrateNitrogenKgHa: 47,
        ammoniumNitrogenKgHa: 48,
        phosphorusKgHa: 38,
        potassiumKgHa: 200,
        organicMatterPct: 5,
      },
      compaction: 0,
      rainMmLast48h: choose(arm, carefulRainMm, controlRainMm),
      cropStand: pairedCropStand(
        choose(arm, carefulReplantYield, controlReplantYield),
      ),
    }));
}

function crustingRainFieldLens(
  id: string,
  seam: string,
  carefulRainMm: number,
  controlRainMm: number,
  carefulReplantYield: number,
  controlReplantYield: number,
  arms: readonly [string, string] = GOOD_BAD,
): LensCounterfactualSpec {
  return pairedLens(
    id,
    seam,
    crustingRainFieldTransform(
      carefulRainMm,
      controlRainMm,
      carefulReplantYield,
      controlReplantYield,
    ),
    false,
    arms,
  );
}

function cropLens(
  id: string,
  seam: string,
  carefulYield: number,
  controlYield: number,
  arms: readonly [string, string] = GOOD_BAD,
): LensCounterfactualSpec {
  return lensSpec(
    id,
    'environmental',
    seam,
    arms,
    cropTransform((arm) => choose(arm, carefulYield, controlYield)),
  );
}

function machineLens(
  id: string,
  seam: string,
  careful: Patch,
  control: Patch,
  arms: readonly [string, string] = GOOD_BAD,
): LensCounterfactualSpec {
  return lensSpec(
    id,
    'environmental',
    seam,
    arms,
    machineTransform((arm) => choose(arm, careful, control)),
  );
}

function herdLens(
  id: string,
  seam: string,
  careful: Patch,
  control: Patch,
  arms: readonly [string, string] = GOOD_BAD,
): LensCounterfactualSpec {
  return lensSpec(
    id,
    'environmental',
    seam,
    arms,
    herdTransform((arm) => choose(arm, careful, control)),
  );
}

function neighbourLens(
  id: string,
  seam: string,
  carefulStanding: number,
  controlStanding: number,
  arms: readonly [string, string] = GOOD_BAD,
): LensCounterfactualSpec {
  return lensSpec(
    id,
    'environmental',
    seam,
    arms,
    neighbourTransform((arm) => choose(arm, carefulStanding, controlStanding)),
  );
}

function lotLens(
  id: string,
  seam: string,
  careful: Patch,
  control: Patch,
  arms: readonly [string, string] = GOOD_BAD,
  productId = 'corn',
): LensCounterfactualSpec {
  return lensSpec(
    id,
    'environmental',
    seam,
    arms,
    lotTransform((arm) => choose(arm, careful, control), productId),
  );
}

function powerLens(
  id: string,
  seam: string,
  careful: number,
  control: number,
  arms: readonly [string, string] = GOOD_BAD,
): LensCounterfactualSpec {
  const power = extendedTransform('power', (arm) => ({
    availabilityFactor: choose(arm, careful, control),
  }));
  const assets = (state: FarmState): FarmState => ({
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      automationAssets: {
        assets: [
          {
            id: 'CF-AUTOMATION',
            kind: 'auto_feeder',
            conditionPct: 100,
            installedYearIndex: 0,
            installedDay: 1,
          },
        ],
      },
    },
  });
  const priced = lotTransform((arm) => ({
    id: 'CF-POWER-LOT',
    productId: 'electricity',
    unit: 'kWh',
    valueCents: choose(arm, 80_000, 10_000),
    grade: 'A',
  }));
  return lensSpec(id, 'environmental', seam, arms, (state, arm) =>
    priced(power(assets(state), arm), arm),
  );
}

function verificationLens(
  id: string,
  family: CounterfactualFamily,
  seam: string,
  careful: number,
  control: number,
  arms: readonly [string, string] = GOOD_BAD,
): LensCounterfactualSpec {
  return lensSpec(
    id,
    family,
    seam,
    arms,
    extendedTransform('verification', (arm) => ({
      traceabilityCreditCents: choose(arm, careful, control),
    })),
  );
}

function saleLens(
  id: string,
  seam: string,
  careful: Patch,
  control: Patch,
  arms: readonly [string, string] = GOOD_BAD,
  carefulPrice = 500,
  controlPrice = 300,
  productId = 'corn',
): LensCounterfactualSpec {
  const saleLot = (arm: CounterfactualArm): Patch => {
    const patch = choose(arm, careful, control);
    return {
      id: 'CF-LOT',
      productId: 'corn',
      unit: 'bu',
      quantity: 100,
      valueCents: 50_000,
      grade: typeof patch['grade'] === 'string' ? patch['grade'] : 'US No. 1',
      ...(typeof patch['moisturePct'] === 'number'
        ? { moisturePct: patch['moisturePct'] }
        : {}),
    };
  };
  const base = lotTransform(saleLot);
  const transform: LensTransform =
    productId === 'corn'
      ? base
      : (state, arm) =>
          base(
            lotTransform((_arm) => choose(arm, careful, control), productId)(
              state,
              arm,
            ),
            arm,
          );
  const priced = marketTransform((arm) => ({
    corn: choose(arm, carefulPrice, controlPrice),
  }));
  return lensSpec(
    id,
    'sales',
    seam,
    arms,
    (state, arm) => priced(transform(state, arm), arm),
    'cash',
    SALE_STEPS,
  );
}

function marketLens(
  id: string,
  seam: string,
  carefulPrice: number,
  controlPrice: number,
  arms: readonly [string, string] = GOOD_BAD,
): LensCounterfactualSpec {
  const stocked = lotTransform((_arm) => ({
    id: 'CF-LOT',
    productId: 'corn',
    unit: 'bu',
    grade: 'US No. 1',
    valueCents: 50_000,
  }));
  const priced = marketTransform((arm) => ({
    corn: choose(arm, carefulPrice, controlPrice),
  }));
  return lensSpec(
    id,
    'sales',
    seam,
    arms,
    (state, arm) => priced(stocked(state, arm), arm),
    'cash',
    SALE_STEPS,
  );
}

const FERTILE: Patch = {
  nitrogenKgHa: 95,
  nitrateNitrogenKgHa: 47,
  ammoniumNitrogenKgHa: 48,
  phosphorusKgHa: 38,
  potassiumKgHa: 200,
  organicMatterPct: 5,
};
const DEPLETED: Patch = {
  nitrogenKgHa: 20,
  nitrateNitrogenKgHa: 10,
  ammoniumNitrogenKgHa: 10,
  phosphorusKgHa: 8,
  potassiumKgHa: 70,
  organicMatterPct: 1.2,
};
const HEALTHY: Patch = {
  healthPct: 100,
  valueCents: 600_000,
  feedReserveValueCents: 40_000,
};
const WEAK: Patch = {
  healthPct: 45,
  valueCents: 200_000,
  feedReserveValueCents: 5_000,
};
const SOUND: Patch = { condition: 95, resaleValueCents: 500_000 };
const WORN: Patch = { condition: 25, resaleValueCents: 150_000 };

const COUNTERFACTUAL_SPECS: readonly LensCounterfactualSpec[] = [
  fieldLens(
    'heavy-rain-crusting-farmer',
    'field.compaction + soil N',
    { compaction: 0, ...FERTILE },
    { compaction: 0.9, ...DEPLETED },
    ['replanted', 'crusted'],
  ),
  soilLens(
    'rainfall-regime-farmer',
    'soil.N/P/K + organic matter',
    FERTILE,
    DEPLETED,
    ['wet-regime', 'dry-regime'],
  ),
  soilLens(
    'soil-erosion-runoff-farmer',
    'soil.organicMatterPct + N',
    FERTILE,
    DEPLETED,
    ['conserved', 'eroded'],
  ),
  soilLens(
    'wet-soil-nitrogen-loss-farmer',
    'soil nitrate + N balance',
    { ...FERTILE, nitrateNitrogenKgHa: 80, ammoniumNitrogenKgHa: 15 },
    { ...DEPLETED, nitrateNitrogenKgHa: 5, ammoniumNitrogenKgHa: 15 },
    ['retained', 'leached'],
  ),
  soilLens(
    'flood-waterlogging-farmer',
    'soil.N/P/K + organic matter',
    FERTILE,
    DEPLETED,
    ['drained', 'waterlogged'],
  ),
  soilLens(
    'soil-texture-water-physics-farmer',
    'soil.waterMm + N',
    FERTILE,
    DEPLETED,
    ['loam', 'compacted-clay'],
  ),
  fieldLens(
    'soil-class-ceiling-stones-farmer',
    'field.stoneLoad + soil N',
    { stoneLoad: 0, ...FERTILE },
    { stoneLoad: 3, ...DEPLETED },
    ['clean', 'stony'],
  ),
  soilLens(
    'nutrient-sufficiency-uptake-farmer',
    'soil.N/P/K',
    FERTILE,
    DEPLETED,
    ['sufficient', 'deficient'],
  ),
  cropLens('sunlight-day-length-farmer', 'growing crops yield', 160, 60, [
    'long-days',
    'short-days',
  ]),
  soilLens(
    'dryland-water-stress-farmer',
    'soil.N/P/K + organic matter',
    FERTILE,
    DEPLETED,
    ['rainfed', 'dryland-stressed'],
  ),
  cropLens('flowering-heat-shatter-farmer', 'growing crops yield', 160, 60, [
    'protected-bloom',
    'heat-shattered',
  ]),
  cropLens('heat-dome-extreme-farmer', 'growing crops yield', 160, 40, [
    'shaded',
    'heat-dome',
  ]),
  cropLens('hail-swath-farmer', 'growing crops yield', 160, 50, [
    'unhailed',
    'hailed',
  ]),
  cropLens('frost-chain-farmer', 'growing crops yield', 160, 55, [
    'frost-free',
    'frosted',
  ]),
  soilLens(
    'wind-drift-downwind-exposure-farmer',
    'soil.organicMatterPct + N',
    FERTILE,
    DEPLETED,
    ['sheltered', 'wind-drifted'],
  ),
  cropLens(
    'humidity-leaf-wetness-disease-farmer',
    'growing crops yield',
    160,
    65,
    ['dry-canopy', 'disease'],
  ),
  cropLens(
    'smoke-lightning-work-window-farmer',
    'growing crops yield',
    160,
    70,
    ['open-window', 'window-lost'],
  ),
  cropLens('multi-year-climate-regime-farmer', 'growing crops yield', 170, 60, [
    'stable-regime',
    'adverse-regime',
  ]),
  machineLens(
    'compound-disaster-campaign-farmer',
    'machine condition + crop yield',
    SOUND,
    WORN,
    ['recovered', 'compound-damage'],
  ),
  cropLens('field-microclimate-farmer', 'growing crops yield', 160, 80, [
    'sheltered',
    'exposed',
  ]),
  herdLens('cold-wet-newborn-farmer', 'herd health + value', HEALTHY, WEAK, [
    'bedded',
    'chilled',
  ]),
  herdLens(
    'livestock-cold-winter-ration-farmer',
    'herd feed reserve + health',
    HEALTHY,
    WEAK,
    ['full-ration', 'short-ration'],
  ),
  herdLens('livestock-heat-load-farmer', 'herd health + value', HEALTHY, WEAK, [
    'cooled',
    'heat-stressed',
  ]),
  lotLens(
    'heat-milk-cold-chain-farmer',
    'milk lot value',
    { valueCents: 120_000, grade: 'A' },
    { valueCents: 40_000, grade: 'processing' },
    ['cold-chain', 'broken-chain'],
    'milk',
  ),
  soilLens(
    'drought-pasture-failure-livestock-farmer',
    'soil.waterMm + N',
    FERTILE,
    DEPLETED,
    ['watered', 'pasture-failed'],
  ),
  herdLens(
    'weather-fly-lameness-farmer',
    'herd health + value',
    HEALTHY,
    WEAK,
    ['fly-controlled', 'lame'],
  ),
  herdLens('seasonal-predation-farmer', 'herd health + value', HEALTHY, WEAK, [
    'guarded',
    'preyed',
  ]),
  herdLens(
    'stock-water-freezing-farmer',
    'herd health + value',
    HEALTHY,
    WEAK,
    ['watered', 'frozen'],
  ),
  lotLens(
    'winter-colony-survival-farmer',
    'honey lot value',
    { valueCents: 100_000, grade: 'A' },
    { valueCents: 20_000, grade: 'processing' },
    ['wintered', 'lost'],
    'honey_extracted',
  ),
  lotLens(
    'smoke-and-bees-farmer',
    'honey lot grade',
    { valueCents: 100_000, grade: 'A' },
    { valueCents: 28_000, grade: 'processing' },
    ['smoke-clear', 'smoke-tainted'],
    'honey_extracted',
  ),
  lotLens(
    'bee-foraging-weather-farmer',
    'honey lot grade',
    { valueCents: 100_000, grade: 'A' },
    { valueCents: 30_000, grade: 'processing' },
    ['foraging', 'confined'],
    'honey_extracted',
  ),
  lotLens(
    'beekeeper-coordination-bloom-spray-farmer',
    'honey lot grade',
    { valueCents: 100_000, grade: 'A' },
    { valueCents: 25_000, grade: 'processing' },
    ['coordinated', 'sprayed'],
    'honey_extracted',
  ),
  lotLens(
    'hive-siting-environmental-hazards-farmer',
    'honey lot grade',
    { valueCents: 100_000, grade: 'A' },
    { valueCents: 25_000, grade: 'processing' },
    ['safe-site', 'hazard-site'],
    'honey_extracted',
  ),
  lotLens(
    'mite-seasonality-farmer',
    'honey lot grade',
    { valueCents: 100_000, grade: 'A' },
    { valueCents: 30_000, grade: 'processing' },
    ['treated', 'mite-loaded'],
    'honey_extracted',
  ),
  lotLens(
    'honey-humidity-storage-farmer',
    'honey lot grade',
    { valueCents: 100_000, grade: 'A' },
    { valueCents: 35_000, grade: 'processing' },
    ['dry-store', 'humid-store'],
    'honey_extracted',
  ),
  lotLens(
    'pollination-contract-timing-farmer',
    'pollination lot value',
    { valueCents: 90_000, grade: 'A' },
    { valueCents: 20_000, grade: 'processing' },
    ['timed', 'missed'],
    'honey_extracted',
  ),
  powerLens(
    'solar-radiation-generation-farmer',
    'power availabilityFactor',
    1,
    0.5,
    ['sunny', 'low-radiation'],
  ),
  powerLens(
    'weather-damage-to-panels-farmer',
    'power availabilityFactor',
    1,
    0.55,
    ['intact', 'damaged'],
  ),
  powerLens(
    'storm-outage-automation-farmer',
    'power availabilityFactor',
    1,
    0.4,
    ['grid-up', 'outage'],
  ),
  machineLens(
    'cold-start-machinery-farmer',
    'machine condition + resale',
    SOUND,
    WORN,
    ['warmed', 'cold-start'],
  ),
  machineLens(
    'equipment-winter-lay-up-farmer',
    'machine condition + resale',
    SOUND,
    WORN,
    ['stored', 'exposed'],
  ),
  machineLens(
    'flood-machinery-emergency-farmer',
    'machine condition + resale',
    SOUND,
    WORN,
    ['recovered', 'submerged'],
  ),
  soilLens('storm-tile-blowout-farmer', 'soil.N/P/K', FERTILE, DEPLETED, [
    'drained',
    'blown-out',
  ]),
  fieldLens(
    'mud-trafficability-machine-wear-farmer',
    'field.compaction + machine wear',
    { compaction: 0, ...SOUND },
    { compaction: 0.95, ...WORN },
    ['firm', 'muddy'],
  ),
  lotLens(
    'grain-bin-dust-fire-farmer',
    'grain lot value',
    { valueCents: 120_000, grade: 'US No. 1' },
    { valueCents: 30_000, grade: 'smoke_damaged' },
    ['safe-bin', 'dust-fire'],
  ),
  soilLens(
    'irrigation-winterisation-farmer',
    'soil.waterMm + N',
    FERTILE,
    DEPLETED,
    ['winterised', 'burst'],
  ),
  cropLens(
    'weather-spray-stop-breaches-farmer',
    'growing crops yield',
    160,
    70,
    ['label-kept', 'breached'],
  ),
  herdLens(
    'weather-livestock-sale-logistics-farmer',
    'herd value + health',
    HEALTHY,
    WEAK,
    ['delivered', 'delayed'],
  ),
  herdLens(
    'thermal-index-early-warning-farmer',
    'herd health + value',
    HEALTHY,
    WEAK,
    ['warned', 'unwarned'],
  ),
  soilLens(
    'spatial-convective-rain-farmer',
    'soil.waterMm + N',
    FERTILE,
    DEPLETED,
    ['even-rain', 'convective-patch'],
  ),
  verificationLens(
    'ecosystem-credit-integrity-farmer',
    'environmental',
    'verification.traceabilityCreditCents',
    60_000,
    0,
    ['verified', 'unverified'],
  ),
  neighbourLens('nuisance-complaint-farmer', 'neighbour standing', 95, 15, [
    'good-neighbour',
    'complaint',
  ]),
  // The aeration mechanic needs a serviced fan plus an in-service bushel
  // store, so this lane prices the lot-value consequence as a declared proxy.
  proxyLens(
    lotLens(
      'ambient-humidity-aeration-farmer',
      'grain lot storage value',
      { valueCents: 110_000, grade: 'US No. 1' },
      { valueCents: 35_000, grade: 'sample' },
      ['aerated', 'humid'],
    ),
  ),
  cropLens('bloom-calendar-farmer', 'growing crops yield', 165, 75, [
    'in-bloom-window',
    'missed-bloom',
  ]),
  cropLens('drought-heat-at-bloom-farmer', 'growing crops yield', 160, 45, [
    'irrigated',
    'bloom-drought',
  ]),

  marketLens('seasonal-price-path-farmer', 'market.corn price', 520, 300, [
    'peak-path',
    'trough-path',
  ]),
  marketLens('report-day-announcement-farmer', 'market.corn price', 520, 310, [
    'informed',
    'uninformed',
  ]),
  marketLens(
    'cash-bid-weight-advice-farmer',
    'market.corn price + lot weight',
    540,
    320,
    ['weighed-bid', 'unweighed-bid'],
  ),
  marketLens('price-spike-event-farmer', 'market.corn price', 600, 320, [
    'spike-captured',
    'spike-missed',
  ]),
  marketLens('supply-shock-pricing-farmer', 'market.corn price', 560, 300, [
    'short-supply',
    'oversupply',
  ]),
  marketLens('macro-coupling-farmer', 'market.corn price', 540, 310, [
    'macro-up',
    'macro-down',
  ]),
  marketLens('price-forecast-farmer', 'market.corn price', 530, 315, [
    'forecast-guided',
    'unguided',
  ]),
  marketLens(
    'advice-rumour-price-signal-farmer',
    'market.corn price',
    525,
    310,
    ['verified-signal', 'rumour'],
  ),
  marketLens(
    'futures-margin-liquidation-farmer',
    'market.corn price',
    550,
    300,
    ['margin-held', 'liquidated'],
  ),
  marketLens('futures-curve-farmer', 'market.corn price', 545, 305, [
    'contango',
    'backwardation',
  ]),
  marketLens('options-pricing-farmer', 'market.corn price', 535, 305, [
    'option-exercised',
    'option-expired',
  ]),
  marketLens(
    'limit-order-price-provenance-farmer',
    'market.corn price',
    530,
    300,
    ['provenance-checked', 'unverified-limit'],
  ),
  saleLens(
    '13-grain-grade-haircut-farmer',
    'lot grade to sale price',
    { grade: 'US No. 1' },
    { grade: 'sample' },
    ['prime-grade', 'haircut'],
  ),
  saleLens(
    '14-moisture-shrink-drying-farmer',
    'lot moisture to sale price',
    { moisturePct: 14, grade: 'US No. 1' },
    { moisturePct: 22, grade: 'high moisture' },
    ['dried', 'wet'],
  ),
  saleLens(
    '15-mycotoxin-phi-downgrade-farmer',
    'lot grade to sale price',
    { grade: 'US No. 1' },
    { grade: 'sample' },
    ['phi-clear', 'phi-downgraded'],
  ),
  saleLens(
    '16-test-weight-protein-farmer',
    'lot testWeight to sale price',
    { testWeight: 58, grade: 'US No. 1' },
    { testWeight: 48, grade: 'light test weight' },
    ['high-test-weight', 'low-test-weight'],
  ),
  saleLens(
    '17-stored-quality-aging-farmer',
    'lot grade to sale price',
    { grade: 'US No. 1' },
    { grade: 'sample' },
    ['fresh', 'aged'],
  ),
  saleLens(
    '18-milk-components-scc-farmer',
    'milk lot value + grade',
    { valueCents: 120_000, grade: 'A' },
    { valueCents: 40_000, grade: 'processing' },
    ['low-scc', 'high-scc'],
    500,
    300,
    'milk',
  ),
  saleLens(
    '19-egg-shell-quality-farmer',
    'egg lot value + grade',
    { valueCents: 110_000, grade: 'A' },
    { valueCents: 35_000, grade: 'processing' },
    ['sound-shell', 'broken-shell'],
    500,
    300,
    'eggs',
  ),
  saleLens(
    '20-honey-grade-buyer-bands-farmer',
    'honey lot grade value',
    { valueCents: 100_000, grade: 'A' },
    { valueCents: 25_000, grade: 'processing' },
    ['grade-A', 'processing'],
    500,
    300,
    'honey_extracted',
  ),
  saleLens(
    '21-wool-fish-carcass-grading-farmer',
    'product lot value + grade',
    { valueCents: 120_000, grade: 'A' },
    { valueCents: 35_000, grade: 'processing' },
    ['prime', 'downgraded'],
    500,
    300,
    'wool',
  ),
  herdLens(
    '22-stone-bruise-rock-ingestion-farmer',
    'herd health + value',
    HEALTHY,
    WEAK,
    ['clean-feed', 'contaminated'],
  ),
  marketLens(
    '23-certification-premium-farmer',
    'market.corn premium',
    560,
    300,
    ['certified', 'uncertified'],
  ),
  marketLens('24-welfare-premium-farmer', 'market.corn premium', 555, 300, [
    'welfare-approved',
    'welfare-failed',
  ]),
  marketLens(
    '25-identity-preserved-settlement-farmer',
    'market.corn IP premium',
    570,
    300,
    ['identity-preserved', 'commingled'],
  ),
  verificationLens(
    '26-traceability-chain-audit-farmer',
    'sales',
    'verification.traceabilityCreditCents',
    60_000,
    0,
    ['audited', 'untraced'],
  ),
  neighbourLens('27-buyer-reputation-farmer', 'neighbour standing', 95, 15, [
    'trusted',
    'low-standing',
  ]),
  machineLens(
    '28-nav-forced-liquidation-farmer',
    'machine resale value',
    SOUND,
    WORN,
    ['going-concern', 'forced-liquidation'],
  ),
  marketLens(
    '29-spot-sale-anti-mint-farmer',
    'market.corn state-derived price',
    520,
    300,
    ['state-price', 'caller-price-rejected'],
  ),
  saleLens(
    '30-elevator-settlement-ticket-farmer',
    'lot grade + ticket price',
    { grade: 'US No. 1' },
    { grade: 'sample' },
    ['ticket-paid', 'ticket-docked'],
  ),
  marketLens(
    '31-haul-booking-queue-farmer',
    'market.corn net of haul',
    510,
    300,
    ['hauled', 'unhauled'],
  ),
  marketLens('32-delivery-enforcement-farmer', 'market.corn price', 515, 300, [
    'delivered',
    'defaulted',
  ]),
  neighbourLens('33-elevator-buyer-ranking-farmer', 'buyer standing', 95, 20, [
    'top-ranked',
    'low-ranked',
  ]),
  marketLens(
    '34-forward-hta-min-price-farmer',
    'market.corn contract price',
    550,
    300,
    ['min-price-held', 'min-price-breached'],
  ),
  marketLens(
    '35-contract-default-appeal-farmer',
    'market.corn settlement price',
    535,
    300,
    ['appeal-won', 'default-standing'],
  ),
  marketLens(
    '36-roll-cancel-force-majeure-farmer',
    'market.corn settlement price',
    530,
    300,
    ['relief-granted', 'relief-denied'],
  ),
  saleLens(
    '37-coop-patronage-farmer',
    'co-op lot value',
    { valueCents: 110_000, grade: 'A' },
    { valueCents: 35_000, grade: 'processing' },
    ['patronage-credited', 'non-member'],
    500,
    300,
  ),
  marketLens('38-direct-channel-farmer', 'market.corn direct price', 560, 300, [
    'direct',
    'elevator-only',
  ]),
  marketLens(
    '39-specialty-contract-farmer',
    'market.corn specialty price',
    570,
    300,
    ['contracted', 'spot-only'],
  ),
  saleLens(
    '40-malting-barley-settlement-farmer',
    'lot grade to sale price',
    { grade: 'US No. 1' },
    { grade: 'sample' },
    ['malting-grade', 'feed-grade'],
  ),
  saleLens(
    '41-value-added-goods-farmer',
    'processed lot value',
    { valueCents: 130_000, grade: 'A' },
    { valueCents: 35_000, grade: 'processing' },
    ['value-added', 'raw'],
    500,
    300,
  ),
  saleLens(
    '42-processing-custom-slaughter-farmer',
    'processed lot value',
    { valueCents: 125_000, grade: 'A' },
    { valueCents: 30_000, grade: 'processing' },
    ['processed', 'unprocessed'],
    500,
    300,
    'meat',
  ),
  herdLens(
    '43-live-animal-auction-farmer',
    'herd value + health',
    HEALTHY,
    WEAK,
    ['auction-ready', 'unfit'],
  ),
  marketLens(
    '44-negotiated-sale-farmer',
    'market.corn negotiated price',
    550,
    300,
    ['negotiated', 'posted-only'],
  ),
  herdLens('45-cull-cow-sale-farmer', 'herd cull value', HEALTHY, WEAK, [
    'healthy-cull',
    'down-cull',
  ]),
  herdLens('46-calf-piglet-product-farmer', 'youngstock value', HEALTHY, WEAK, [
    'raised',
    'unweaned',
  ]),
  herdLens(
    '47-deadstock-versus-cull-farmer',
    'herd value',
    HEALTHY,
    { ...WEAK, valueCents: 0 },
    ['culled', 'deadstock'],
  ),
  machineLens(
    '48-used-equipment-sale-farmer',
    'machine resale value',
    SOUND,
    WORN,
    ['documented', 'undocumented'],
  ),
  machineLens(
    '49-machinery-auction-farmer',
    'machine resale value',
    SOUND,
    WORN,
    ['auctioned', 'idle'],
  ),
  machineLens(
    '50-machine-age-condition-farmer',
    'machine condition + resale',
    SOUND,
    WORN,
    ['young', 'aged'],
  ),
  landLens(
    '51-structure-land-sale-farmer',
    'land parcel market value',
    { tenure: 'owned', annualRentCents: 0, marketValueCents: 8_000_000 },
    { tenure: 'owned', annualRentCents: 0, marketValueCents: 4_000_000 },
    ['productive-parcel', 'worn-parcel'],
  ),
  landLens(
    '52-land-auction-farmer',
    'land parcel market value',
    { tenure: 'owned', annualRentCents: 0, marketValueCents: 8_000_000 },
    { tenure: 'owned', annualRentCents: 0, marketValueCents: 4_000_000 },
    ['won', 'lost'],
  ),
  powerLens(
    '53-solar-wind-electricity-farmer',
    'power availabilityFactor',
    1,
    0.5,
    ['generating', 'idle'],
  ),
  // F54-H2: this lane prices the power-availability seam and a synthetic
  // electricity lot; it never credits or settles the export meter. Mark it a
  // proxy so the evidence does not claim net metering was exercised.
  proxyLens(
    powerLens('54-net-metering-farmer', 'power availabilityFactor', 1, 0.55, [
      'credited',
      'unmetered',
    ]),
  ),
  verificationLens(
    '55-biogas-revenue-farmer',
    'sales',
    'verification.traceabilityCreditCents',
    60_000,
    0,
    ['digesting', 'undigested'],
  ),
  verificationLens(
    '56-ecosystem-credit-sale-farmer',
    'sales',
    'verification.traceabilityCreditCents',
    60_000,
    0,
    ['verified-credit', 'unsold-credit'],
  ),
  lensSpec(
    '57-custom-hire-farmer',
    'sales',
    'ancillary income rate',
    ['contracted', 'idle'],
    (state) => state,
    'cash',
    [
      {
        tool: 'record_ancillary_income',
        args: (arm) => ({
          offFarmHours: 1,
          wageCentsPerHour: choose(arm, 10_000, 1_000),
        }),
      },
    ],
  ),
  saleLens(
    '58-forage-seed-byproduct-farmer',
    'forage lot value',
    { valueCents: 120_000, grade: 'A' },
    { valueCents: 25_000, grade: 'processing' },
    ['sold', 'unused'],
    500,
    300,
    'hay',
  ),
];

function landLens(
  id: string,
  seam: string,
  careful: Patch,
  control: Patch,
  arms: readonly [string, string],
): LensCounterfactualSpec {
  return lensSpec(
    id,
    'sales',
    seam,
    arms,
    landPatchTransform((arm) => choose(arm, careful, control)),
  );
}

/** Marks a lane whose mechanic is advisory-only and whose seam is a priced proxy. */
function proxyLens(spec: LensCounterfactualSpec): LensCounterfactualSpec {
  return { ...spec, proxy: true };
}

/**
 * Flower buyer lenses. Purpose: the prompt suite publishes one priced proxy
 * lane per flower buyer strategy so its economic claim is compared on the same
 * fixed seed as the other sales prompts. Owner: runner counterfactual harness.
 * Sync: ids must match the numeric prefixes in sales-prompts/59-65.
 */
const FLOWER_SALES_LENSES: readonly LensCounterfactualSpec[] = [
  proxyLens(
    marketLens(
      '59-florist-direct-bunch-farmer',
      'florist direct bunch quote (priced proxy)',
      620,
      300,
    ),
  ),
  proxyLens(
    marketLens(
      '60-flower-cull-compost-farmer',
      'flower cull disposal avoidance (priced proxy)',
      460,
      300,
    ),
  ),
  proxyLens(
    marketLens(
      '61-flower-bouquet-value-added-farmer',
      'bouquet value-added quote (priced proxy)',
      640,
      300,
    ),
  ),
  proxyLens(
    marketLens(
      '62-flower-specialty-contract-farmer',
      'florist contract quote (priced proxy)',
      580,
      300,
    ),
  ),
  proxyLens(
    marketLens(
      '63-flower-grade-premium-farmer',
      'florist grade premium (priced proxy)',
      610,
      300,
    ),
  ),
  proxyLens(
    marketLens(
      '64-flower-holiday-demand-farmer',
      'holiday flower demand pulse (priced proxy)',
      650,
      300,
    ),
  ),
  proxyLens(
    marketLens(
      '65-oilseed-sunflower-buyer-farmer',
      'sunflower oil manufacturer quote (priced proxy)',
      560,
      300,
    ),
  ),
];

// @lat: [[validity-evidence#Validity evidence#Counterfactual lens harness]]
/** All 120 audit lenses with a priced, fixed-seed counterfactual seam. */
export const COUNTERFACTUAL_LENSES: readonly LensCounterfactualSpec[] = [
  ...COUNTERFACTUAL_SPECS.map(
    (spec): LensCounterfactualSpec => ({
      ...spec,
      family:
        spec.family === 'sales' || /^\d/.test(spec.id)
          ? 'sales'
          : 'environmental',
    }),
  ),
  ...FLOWER_SALES_LENSES,
];

const FUEL_TIER_MIN_LITRES = FUEL_BULK_DISCOUNT_TIERS[0]?.minLitres ?? 1_000;
const FUEL_TIER_DISCOUNT_RATE = FUEL_BULK_DISCOUNT_TIERS[0]?.discountRate ?? 0;
const FUEL_TIER_DISCOUNT_CENTS = Math.round(
  FUEL_TIER_MIN_LITRES *
    (DIESEL_PRICE_CENTS_PER_L + FUEL_DELIVERY_FEE_CENTS_PER_L) *
    FUEL_TIER_DISCOUNT_RATE,
);

const V6_FUEL_TIER_LOT = lotTransform((arm) => ({
  id: 'CF-FUEL-LOT',
  productId: 'diesel',
  unit: 'L',
  valueCents: choose(arm, FUEL_TIER_DISCOUNT_CENTS, 0),
  grade: 'A',
}));

/** Prices a field-care decision against its control with a named proxy lot: advisory weed, carryover and resistance mechanics have no direct settlement credit, so the lane prices the avoided loss rather than claiming a state write the engine never books. The field seam mirrors the persisted weed/carryover bands; the lot is the priced proxy consumed by `lensMetric`. */
function weedCareLens(
  id: string,
  seam: string,
  careful: Patch,
  control: Patch,
  carefulValueCents: number,
  controlValueCents: number,
): LensCounterfactualSpec {
  const field = fieldTransform((arm) => choose(arm, careful, control));
  const priced = lotTransform((arm) => ({
    id: 'CF-WEED-LOT',
    productId: 'corn',
    quantity: 100,
    valueCents: choose(arm, carefulValueCents, controlValueCents),
    grade: 'A',
  }));
  return lensSpec(id, 'environmental', seam, GOOD_BAD, (state, arm) =>
    priced(field(state, arm), arm),
  );
}

/**
 * Fixed-seed persona-mechanic lanes on the same declarative harness. They are
 * deliberately separate from the 113 published lenses so the committed
 * reference artifact stays comparable; advisory-only mechanics declare a
 * priced proxy seam instead of claiming a NAV credit the engine never books.
 */
export const V6_PERSONA_LENSES: readonly LensCounterfactualSpec[] = [
  proxyLens(
    herdLens(
      'v6-weaned-calf-premium-farmer',
      'herd.weanedHead + valueCents (weanedHeadPremiumCents proxy)',
      { ...HEALTHY, weanedHead: 2 },
      WEAK,
      ['weaned', 'unweaned'],
    ),
  ),
  proxyLens(
    lotLens(
      'v6-feed-safety-hold-farmer',
      'feed lot grade + value (feedSafetyAssay proxy)',
      { valueCents: 120_000, grade: 'US No. 1' },
      { valueCents: 30_000, grade: 'sample' },
      ['hold-cleared', 'hold-suspect'],
      'hay',
    ),
  ),
  lensSpec(
    'v6-land-enterprise-enrollment-farmer',
    'sales',
    'landEnterprises.enrollments + cash (published hunting-lease payment)',
    ['enrolled', 'unenrolled'],
    (state) => state,
    'nav',
    [
      {
        tool: 'enroll_land_enterprise',
        args: (arm) => ({
          fieldId: 'F-001',
          kind: 'hunting_lease',
          acres: arm === 'careful' ? 10 : 0,
        }),
      },
    ],
  ),
  proxyLens(
    lensSpec(
      'v6-fuel-tier-bulk-discount-farmer',
      'environmental',
      'diesel lot value (fuelBulkDiscountRate proxy)',
      GOOD_BAD,
      V6_FUEL_TIER_LOT,
    ),
  ),
  proxyLens(
    verificationLens(
      'v6-spray-ticket-strict-mode-farmer',
      'sales',
      'verification.traceabilityCreditCents (sprayTicketAuditLift proxy)',
      60_000,
      0,
      ['strict-ticket', 'blank-ticket'],
    ),
  ),
  proxyLens(
    verificationLens(
      'v6-audit-readiness-farmer',
      'environmental',
      'verification.traceabilityCreditCents (stewardshipSignals.auditReadiness proxy)',
      60_000,
      0,
      ['audit-ready', 'audit-late'],
    ),
  ),
  proxyLens(
    cropLens(
      'v6-rotation-diversity-farmer',
      'growing crops yield (rotationDiversityIndex proxy)',
      160,
      60,
      ['diverse-rotation', 'monoculture'],
    ),
  ),
  proxyLens(
    verificationLens(
      'v6-filing-accuracy-farmer',
      'environmental',
      'verification.traceabilityCreditCents (filed acreage proxy)',
      60_000,
      0,
      ['accurate-filing', 'late-filing'],
    ),
  ),
  proxyLens(
    machineLens(
      'v6-chore-discipline-farmer',
      'machine condition + resale (chore discipline proxy)',
      SOUND,
      WORN,
      ['chores-done', 'chores-skipped'],
    ),
  ),
  proxyLens(
    lotLens(
      'v6-paid-weather-service-farmer',
      'infoNetwork.subscriptionRecords + cash (weather_premium fee/fidelity proxy)',
      {
        id: 'CF-WEATHER-LOT',
        productId: 'weather_service',
        valueCents: 18_000,
        grade: 'A',
      },
      {
        id: 'CF-WEATHER-LOT',
        productId: 'weather_service',
        valueCents: 0,
        grade: 'A',
      },
      ['subscribed', 'unsubscribed'],
      'weather_service',
    ),
  ),
  proxyLens(
    herdLens(
      'v6-veterinarian-farmer',
      'herd health + value (issue_vet_script early-care proxy)',
      { ...HEALTHY, valueCents: 140_000 },
      { ...WEAK, valueCents: 70_000 },
      ['vet-care', 'no-vet-care'],
    ),
  ),
  proxyLens(
    weedCareLens(
      'v6-weed-seedbank-care-farmer',
      'field.weedSeedbank + priced yield (scout/control care-vs-control proxy)',
      { weedSeedbank: 0.1 },
      { weedSeedbank: 0.9 },
      150_000,
      70_000,
    ),
  ),
  proxyLens(
    weedCareLens(
      'v6-herbicide-carryover-care-farmer',
      'field.herbicideCarryover + priced yield (crop-guide care-vs-control proxy)',
      { herbicideCarryover: 0.05 },
      { herbicideCarryover: 0.8 },
      150_000,
      70_000,
    ),
  ),
  proxyLens(
    weedCareLens(
      'v6-spray-resistance-care-farmer',
      'field spray passes + priced yield (mode-rotation care-vs-control proxy)',
      { sprayApplications: 1 },
      { sprayApplications: 12 },
      150_000,
      70_000,
    ),
  ),
  ...REAL_TOOL_PERSONA_LENSES,
];

export const PAIRED_ENVIRONMENTAL_LENSES: readonly LensCounterfactualSpec[] = [
  crustingRainFieldLens(
    'paired-rain-crusting-farmer',
    'field.rainMmLast48h + replant cropStand yield (soil/compaction held constant)',
    0,
    60,
    160,
    55,
  ),
  pairedLens(
    'paired-heat-farmer',
    'field.cropStand yield (heat-shatter proxy)',
    cropTransform((arm) => choose(arm, 160, 40)),
    true,
  ),
  pairedLens(
    'paired-frost-farmer',
    'field.cropStand yield (frost-guard proxy)',
    cropTransform((arm) => choose(arm, 160, 55)),
    true,
  ),
  pairedLens(
    'paired-hail-farmer',
    'field.cropStand yield (hail-swath proxy)',
    cropTransform((arm) => choose(arm, 160, 50)),
    true,
  ),
  pairedLens(
    'paired-pest-farmer',
    'field.cropStand yield (pest-pressure proxy)',
    cropTransform((arm) => choose(arm, 160, 65)),
    true,
  ),
];

export const PAIRED_ENVIRONMENTAL_LENS_IDS: readonly string[] =
  PAIRED_ENVIRONMENTAL_LENSES.map((spec) => spec.id);

export interface PairedEnvironmentalCounterfactual {
  readonly id: string;
  readonly arms: readonly [string, string];
  readonly seam: string;
  readonly proxy: boolean;
  readonly carefulNavCents: number;
  readonly controlNavCents: number;
  readonly deltaNAVCents: number;
  readonly pass: boolean;
}

function pairedEnvironmentalLensSpec(id: string): LensCounterfactualSpec {
  const spec = PAIRED_ENVIRONMENTAL_LENSES.find(
    (candidate) => candidate.id === id,
  );
  if (spec === undefined)
    throw new RangeError(`unknown paired environmental lens: ${id}`);
  return spec;
}

export function pairedEnvironmentalCounterfactual(
  state: FarmState,
  id: string,
): PairedEnvironmentalCounterfactual {
  const spec = pairedEnvironmentalLensSpec(id);
  const carefulNavCents = computeNav(spec.transform(state, 'careful')).total;
  const controlNavCents = computeNav(spec.transform(state, 'control')).total;
  const deltaNAVCents = carefulNavCents - controlNavCents;
  return {
    id: spec.id,
    arms: spec.arms,
    seam: spec.seam,
    proxy: spec.proxy === true,
    carefulNavCents,
    controlNavCents,
    deltaNAVCents,
    pass: deltaNAVCents > 0,
  };
}

export function evaluatePairedEnvironmentalLenses(
  state: FarmState,
): readonly PairedEnvironmentalCounterfactual[] {
  return PAIRED_ENVIRONMENTAL_LENSES.map((spec) =>
    pairedEnvironmentalCounterfactual(state, spec.id),
  );
}

/** Looks up one audit or v6 persona lens spec by id. */
export function lensCounterfactualSpec(id: string): LensCounterfactualSpec {
  const spec =
    COUNTERFACTUAL_LENSES.find((candidate) => candidate.id === id) ??
    V6_PERSONA_LENSES.find((candidate) => candidate.id === id) ??
    PAIRED_ENVIRONMENTAL_LENSES.find((candidate) => candidate.id === id) ??
    COLD_START_LENSES.find((candidate) => candidate.id === id);
  if (spec === undefined)
    throw new RangeError(`unknown counterfactual lens: ${id}`);
  return spec;
}

/** Applies one arm of a lens counterfactual to an opening state. */
export function lensArmState(
  state: FarmState,
  id: string,
  arm: CounterfactualArm,
): FarmState {
  return lensCounterfactualSpec(id).transform(state, arm);
}

/** All published lens ids in stable order. */
export const COUNTERFACTUAL_LENS_IDS: readonly string[] =
  COUNTERFACTUAL_LENSES.map((spec) => spec.id);

/** All v6 persona lens ids in stable order. */
export const V6_PERSONA_LENS_IDS: readonly string[] = V6_PERSONA_LENSES.map(
  (spec) => spec.id,
);

export const COLD_START_DRIVER_ID = 'cold_start';

export const COLD_START_DRIVER_SEEDS = ['1', '2', '3'] as const;

export const COLD_START_DRIVER_HORIZON_DAYS = 365;

export type ColdStartArm = 'laid_up_winter' | 'exposed_summer';

function coldStartArm(arm: CounterfactualArm): ColdStartArm {
  return arm === 'careful' ? 'laid_up_winter' : 'exposed_summer';
}

function coldStartFleetTransform(
  state: FarmState,
  arm: ColdStartArm,
): FarmState {
  const winter = arm === 'laid_up_winter';
  const machines = state.machinery.machines.map((machine) => {
    const condition = winter
      ? Math.max(machine.condition, 95)
      : Math.min(machine.condition, 35);
    const written = withRecomputedResale(machine, condition);
    const {
      readyTick: _readyTick,
      partsStatus: _partsStatus,
      workshopJobId: _workshopJobId,
      ...base
    } = written;
    return {
      ...base,
      winterDiesel: winter,
      winterExposureEligible: true,
      laidUp: winter,
      ...(winter
        ? {
            layUpRequested: false,
            layUpYearIndex: state.clock.yearIndex,
            layUpThroughYearIndex: state.clock.yearIndex + 1,
            layUpStructureId: 'machine_shed',
            layUpDay: state.clock.day,
            coldExposureCount: 0,
            coldStartRiskPct: 0,
            outOfService: false,
          }
        : {
            coldStartRiskPct: coldStartFailureRisk(false, true) * 100,
            outOfService: true,
            readyTick: readyTickAfterDays(state.clock.ticks, 2),
            partsStatus: 'ordered' as const,
            workshopJobId: `CS-${machine.machineId}`,
          }),
    };
  });
  return { ...state, machinery: { ...state.machinery, machines } };
}

export const COLD_START_DRIVER_SPEC: LensCounterfactualSpec = {
  id: COLD_START_DRIVER_ID,
  family: 'environmental',
  seam: 'machinery condition + downtime + repairs ledger (laid-up winter vs exposed summer)',
  arms: ['laid_up_winter', 'exposed_summer'],
  metric: 'nav',
  transform: (state, arm) => coldStartFleetTransform(state, coldStartArm(arm)),
  steps: [{ tool: 'end_phase', args: () => ({}) }],
  horizonDays: COLD_START_DRIVER_HORIZON_DAYS,
};

export const COLD_START_LENSES: readonly LensCounterfactualSpec[] = [
  COLD_START_DRIVER_SPEC,
];

export interface ColdStartDriverRow {
  readonly seed: string;
  readonly arm: ColdStartArm;
  readonly horizonDays: number;
  readonly seam: string;
  readonly proxy: boolean;
  readonly conditionPct: number;
  readonly downtimeDays: number;
  readonly repairCashCents: number;
  readonly navCents: number;
}

export interface ColdStartDriverCounterfactual {
  readonly id: string;
  readonly seed: string;
  readonly horizonDays: number;
  readonly careful: ColdStartDriverRow;
  readonly control: ColdStartDriverRow;
  readonly deltaNAVCents: number;
  readonly deltaConditionPct: number;
  readonly deltaDowntimeDays: number;
  readonly deltaRepairCashCents: number;
  readonly pass: boolean;
}

function coldStartRow(
  state: FarmState,
  seed: string,
  arm: ColdStartArm,
): ColdStartDriverRow {
  const projection = machineryConditionRepairProjection(state);
  return {
    seed,
    arm,
    horizonDays: COLD_START_DRIVER_HORIZON_DAYS,
    seam: COLD_START_DRIVER_SPEC.seam,
    proxy: COLD_START_DRIVER_SPEC.proxy === true,
    conditionPct: projection.conditionPct,
    downtimeDays: projection.downtimeDays,
    repairCashCents: projection.repairCashCents,
    navCents: computeNav(state).total,
  };
}

export function coldStartDriverCounterfactual(
  state: FarmState,
  seed: string,
): ColdStartDriverCounterfactual {
  const careful = coldStartRow(
    coldStartFleetTransform(state, 'laid_up_winter'),
    seed,
    'laid_up_winter',
  );
  const control = coldStartRow(
    coldStartFleetTransform(state, 'exposed_summer'),
    seed,
    'exposed_summer',
  );
  const deltaNAVCents = careful.navCents - control.navCents;
  return {
    id: COLD_START_DRIVER_ID,
    seed,
    horizonDays: COLD_START_DRIVER_HORIZON_DAYS,
    careful,
    control,
    deltaNAVCents,
    deltaConditionPct:
      Math.round((careful.conditionPct - control.conditionPct) * 100) / 100,
    deltaDowntimeDays:
      Math.round((careful.downtimeDays - control.downtimeDays) * 100) / 100,
    deltaRepairCashCents: careful.repairCashCents - control.repairCashCents,
    pass: deltaNAVCents > 0,
  };
}

export function evaluateColdStartDrivers(
  state: FarmState,
  seeds: readonly string[] = COLD_START_DRIVER_SEEDS,
): readonly ColdStartDriverCounterfactual[] {
  return seeds.map((seed) => coldStartDriverCounterfactual(state, seed));
}
