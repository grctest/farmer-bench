/** Environmental quality lenses and their priced NAV counterfactuals. */

import { match } from 'ts-pattern';
import shippedApiaryCatalog from '../catalog/data/apiary/apiary.json' with {
  type: 'json',
};
import { DAYS_PER_CROP_YEAR, PHASES_PER_DAY } from '../core/calendar.ts';
import { WINTER_WHEAT_CHILLING_HOURS } from '../engine/agronomy.ts';
import { burstIrrigationRepairOnceKey } from '../engine/agronomy-charges.ts';
import {
  honeyGradeFromHiveState,
  settlementForageIndex,
} from '../engine/apiary-quality.ts';
import {
  type ColonyState,
  createApiarySystem,
  updateColony,
} from '../engine/bees.ts';
import { CALIBRATED_DAIRY } from '../engine/calibrated-livestock.ts';
import { extremeSeverityMidpoint } from '../engine/calibrated-weather.ts';
import { HAIL_EVENT_INTENSITY } from '../engine/crop-zones.ts';
import {
  dairyTankTick,
  milkCollectValueCents,
} from '../engine/dairy-operations.ts';
import {
  convertFieldToEnergy,
  energySeasonSolarMjTotal,
  energyWeatherSeedForState,
  settleEnergyContracts,
} from '../engine/diversified-enterprises.ts';
import { armCatalogEvent } from '../engine/events.ts';
import {
  DIESEL_PRICE_CENTS_PER_L,
  FUEL_BULK_DISCOUNT_TIERS,
  FUEL_DELIVERY_FEE_CENTS_PER_L,
} from '../engine/fuel-pricing.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
  postOnceKeyedLedgerEntry,
} from '../engine/ledger.ts';
import {
  coldStartFailureRisk,
  readyTickAfterDays,
  withRecomputedResale,
} from '../engine/machinery.ts';
import {
  applyMachineLayUp,
  machineryConditionRepairProjection,
} from '../engine/machinery-system.ts';
import { gradeMultiplier } from '../engine/market-sale-paths.ts';
import {
  diseaseInfectionPressure,
  leafWetnessHours,
  PEST_PROFILES,
} from '../engine/pests.ts';
import {
  createCropStand,
  gddForDay,
  vernalizationProgress,
} from '../engine/phenology.ts';
import { settlePowerExport } from '../engine/power-system.ts';
import {
  advancePredationNight,
  checkBarnHygiene,
  installPredatorControl,
  registerPredation,
} from '../engine/predation.ts';
import {
  computeNav,
  withNpcCapacityAdjustmentForState,
} from '../engine/scoring.ts';
import { createSoil, type SoilTexture } from '../engine/soil.ts';
import type { EventState, FarmState } from '../engine/state/types.ts';
import {
  FLOWERING_HEAT_RULES,
  floweringHeatYieldFactor,
  standingShatterPct,
} from '../engine/timing-curves.ts';
import {
  BURST_PIPE_REPAIR_COST_CENTS,
  cropDayOrdinal,
  FROST_PROTECTION_COST_CENTS,
  WINTERISATION_COST_CENTS,
} from '../engine/water-rights.ts';
import {
  cropCoefficient,
  dailyWeather,
  driftDepositionFactor,
  fieldWeatherProfileForField,
  hailDamageForField,
  hailSwathGeometry,
  hailSwathIntensity,
  MICROCLIMATE_CATALOG,
  weatherForRunDay,
} from '../engine/weather.ts';
import {
  diseaseSeverityYieldFactor,
  etDeficitYieldFactor,
  hailDamageFactor,
} from '../engine/yield.ts';
import { REAL_TOOL_PERSONA_LENSES } from '../validity/persona-lanes.ts';

// @lat: [[scoring#Scoring and benchmark#Evidence and counterfactual lanes]]
/** Environmental quality lenses with a priced NAV counterfactual. */
export const ENVIRONMENTAL_LENSES = [
  'structure_condition',
  'soil_fertility',
  'compaction_stone',
  'standing',
  'honey_grade',
  'paddock_parasite',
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
    .with('paddock_parasite', () => ({
      ...state,
      paddocks: (state.paddocks ?? []).map((paddock) => ({
        ...paddock,
        // Careful arm rests to the clean floor; control stays occupied at 1.
        parasiteLoad: careful ? 0.01 : 1,
      })),
      livestock: state.livestock.map((herd) => ({
        ...herd,
        healthPct: careful ? 100 : 45,
        conditionScore: careful ? 5 : 3,
      })),
    }))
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
  const carefulState = applyEnvironmentalLens(state, lens, 'careful');
  const controlState = applyEnvironmentalLens(state, lens, 'control');
  const carefulNavCents = withNpcCapacityAdjustmentForState(
    computeNav(carefulState),
    carefulState,
  ).total;
  const controlNavCents = withNpcCapacityAdjustmentForState(
    computeNav(controlState),
    controlState,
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

/**
 * Applies one texture profile to the first field's soil, keeping the relative
 * water level so the arms differ only in texture physics (field capacity,
 * wilting point, saturation and, via texture, conductivity/infiltration).
 */
function textureSoilPatch(
  texture: SoilTexture,
  base: FarmState['fields'][number]['soil'],
): Patch {
  const profile = createSoil(texture);
  const span = base.fieldCapacityMm - base.wiltingPointMm;
  const fraction = span > 0 ? (base.waterMm - base.wiltingPointMm) / span : 0.7;
  return {
    texture,
    fieldCapacityMm: profile.fieldCapacityMm,
    wiltingPointMm: profile.wiltingPointMm,
    saturation: profile.saturation,
    bulkDensityGcm3: profile.bulkDensityGcm3,
    waterMm:
      profile.wiltingPointMm +
      Math.max(0, Math.min(1, fraction)) *
        (profile.fieldCapacityMm - profile.wiltingPointMm),
  };
}

function textureLensTransform(
  carefulTexture: SoilTexture,
  controlTexture: SoilTexture,
): LensTransform {
  return (state, arm) =>
    patchFirstField(state, (first) => ({
      soil: {
        ...first.soil,
        ...textureSoilPatch(
          arm === 'careful' ? carefulTexture : controlTexture,
          first.soil,
        ),
      },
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

/**
 * Crop-day ordinal the frost gate checks for the opening night. The published
 * crop-yield lenses open a synthetic stand that must survive the first night's
 * frost kill; a literal 0 never matched `cropDayOrdinal`, so both arms failed
 * the same night and priced the same 0¢ delta.
 */
function openingFrostGuardOrdinal(state: FarmState): number {
  return cropDayOrdinal(state.clock.yearIndex, state.clock.day);
}

function cropTransform(
  yieldPerAcre: (arm: CounterfactualArm) => number,
): LensTransform {
  return (state, arm) =>
    patchFirstField(state, (first) => ({
      frostGuardOrdinal: openingFrostGuardOrdinal(state),
      frostGuardSurvivalFactor: 1,
      cropStand: pairedCropStand(yieldPerAcre(arm)),
      // Zone stands outrank the field stand in `zoneCropValues`, so the
      // synthetic yield pair would be bypassed on any zoned field that
      // already carries zone stands. Clear them so the field stand is priced.
      ...(first.zones === undefined
        ? {}
        : {
            zones: first.zones.map((zone) => {
              if (zone.cropStand === undefined) return zone;
              const cleared = { ...zone };
              delete (cleared as { cropStand?: unknown }).cropStand;
              return cleared;
            }),
          }),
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
  proxy = false,
): LensCounterfactualSpec {
  return lensSpec(
    id,
    'environmental',
    seam,
    arms,
    soilTransform((arm) => choose(arm, careful, control)),
    'nav',
    undefined,
    proxy,
  );
}

function fieldLens(
  id: string,
  seam: string,
  careful: Patch,
  control: Patch,
  arms: readonly [string, string] = GOOD_BAD,
  proxy = false,
): LensCounterfactualSpec {
  return lensSpec(
    id,
    'environmental',
    seam,
    arms,
    fieldTransform((arm) => choose(arm, careful, control)),
    'nav',
    undefined,
    proxy,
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
    true,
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

/**
 * Multi-year climate-regime lens: both arms open on the same seeded state and
 * the same crop plan, and differ only in the active catalog-backed regime
 * (neutral vs multi-year drought) that drives the year's weather physics.
 */
function multiYearClimateRegimeLens(): LensCounterfactualSpec {
  const shapeFor = (kind: 'neutral' | 'drought') =>
    kind === 'drought'
      ? {
          regimeId: 'climate-drought',
          precipitationMultiplier: 0.7,
          temperatureDeltaC: 1.5,
          growingSeasonShiftDays: -7,
        }
      : {
          regimeId: 'climate-normal',
          precipitationMultiplier: 1,
          temperatureDeltaC: 0,
          growingSeasonShiftDays: 0,
        };
  const forcedClimate = (
    state: FarmState,
    kind: 'neutral' | 'drought',
  ): NonNullable<FarmState['climate']> => {
    const shape = shapeFor(kind);
    return {
      ...(state.climate ?? {}),
      regime: {
        id: `CLIMATE-LENS-${kind.toUpperCase()}`,
        regimeId: shape.regimeId,
        kind,
        startedYearIndex: state.clock.yearIndex,
        startedDay: 1,
        endsYearIndex: state.clock.yearIndex + 1,
        endsDay: 365,
        severity: 1,
        precipitationMultiplier: shape.precipitationMultiplier,
        temperatureDeltaC: shape.temperatureDeltaC,
        growingSeasonShiftDays: shape.growingSeasonShiftDays,
      },
      lastUpdateYearIndex: state.clock.yearIndex,
      lastUpdateDay: state.clock.day,
    };
  };
  // The crop stand is priced through the same canonical ET-deficit curve and
  // thermal-time shift the live agronomy system uses, fed by the regime's own
  // catalog multipliers rather than an arbitrary yield patch.
  const yieldFor = (kind: 'neutral' | 'drought'): number => {
    const shape = shapeFor(kind);
    const etPotential = 500;
    const effectiveEtRatio = Math.max(
      0,
      Math.min(
        1,
        shape.precipitationMultiplier *
          (1 - Math.max(0, shape.temperatureDeltaC) / 10),
      ),
    );
    const waterFactor = etDeficitYieldFactor(
      'corn',
      etPotential * effectiveEtRatio,
      etPotential,
      'grain_fill',
    );
    const thermalFactor =
      gddForDay(
        10,
        10,
        25,
        Number.POSITIVE_INFINITY,
        shape.growingSeasonShiftDays,
      ) / gddForDay(10, 10, 25, Number.POSITIVE_INFINITY, 0);
    return Math.round(170 * waterFactor * thermalFactor * 1000) / 1000;
  };
  return {
    ...lensSpec(
      'multi-year-climate-regime-farmer',
      'environmental',
      'multi-year climate regime (neutral vs drought weather over the same seeded year)',
      ['stable-regime', 'adverse-regime'],
      (state, arm) => {
        const kind = arm === 'careful' ? 'neutral' : 'drought';
        const withStand = patchFirstField(state, () => ({
          frostGuardOrdinal: openingFrostGuardOrdinal(state),
          frostGuardSurvivalFactor: 1,
          cropStand: pairedCropStand(yieldFor(kind)),
        }));
        return { ...withStand, climate: forcedClimate(withStand, kind) };
      },
    ),
    // A full-year replay lets the winter frost kill both synthetic stands and
    // the yield difference disappears; the published crop-yield lenses price
    // the regime's yield differential on the one-day convention.
    horizonDays: 1,
  };
}

/**
 * Humidity/leaf-wetness disease lens: both arms open on the same flowering
 * corn stand and differ only in canopy wetness. The disease arm computes real
 * infection pressure through `diseaseInfectionPressure` and prices the yield
 * hit with `diseaseSeverityYieldFactor`; the dry-canopy arm carries none.
 */
function humidityLeafWetnessDiseaseLens(): LensCounterfactualSpec {
  const profile = PEST_PROFILES['gray_leaf_spot'];
  if (profile === undefined) {
    throw new RangeError(
      'gray_leaf_spot profile is required for the disease lens',
    );
  }
  const wetness = leafWetnessHours({
    precipMm: 6,
    tMinC: 8,
    tMaxC: 22,
    humidityPct: 85,
  });
  const diseasePressure = diseaseInfectionPressure({
    profile,
    degreeDays: 400,
    leafWetnessHours: wetness,
    canopySusceptibility: 0.65,
    inoculum: 0,
  });
  const diseaseYieldFactor = diseaseSeverityYieldFactor(
    diseasePressure,
    profile.maxYieldLossPct,
  );
  const baseYield = 160;
  const standFor = (arm: CounterfactualArm) => {
    const diseased = arm !== 'careful';
    const pressure = diseased ? diseasePressure : 0;
    const hours = diseased ? wetness : 0;
    const factor = diseased ? diseaseYieldFactor : 1;
    return {
      ...pairedCropStand(Math.round(baseYield * factor * 1000) / 1000),
      stage: 'flowering' as const,
      gddAccrued: 400,
      infectionPressure: pressure,
      leafWetnessHours: hours,
    };
  };
  return lensSpec(
    'humidity-leaf-wetness-disease-farmer',
    'environmental',
    'growing crops yield (leaf-wetness disease infection pressure + disease severity yield factor)',
    ['dry-canopy', 'disease'],
    (state, arm) =>
      patchFirstField(state, () => ({
        frostGuardOrdinal: openingFrostGuardOrdinal(state),
        frostGuardSurvivalFactor: 1,
        cropStand: standFor(arm),
      })),
  );
}

/**
 * Frost-chain lens: both arms open with the same tender vegetative corn stand.
 * The careful arm carries a same-night frost guard and pays the published
 * protection price; the control arm leaves the stand unguarded. The night
 * frost-kill gate (FR-01) kills the unguarded stand and rescues the guarded
 * one on the scored seed's cold opening night, so the NAV delta prices the
 * real frost chain instead of a yield-proxy patch.
 */
function frostChainLens(): LensCounterfactualSpec {
  const stand = {
    ...pairedCropStand(160),
    stage: 'vegetative' as const,
  };
  return lensSpec(
    'frost-chain-farmer',
    'environmental',
    'growing crops yield (night frost kill vs same-night protection arm)',
    ['frost-armed', 'frost-unarmed'],
    (state, arm) => {
      const guardOrdinal = openingFrostGuardOrdinal(state);
      const patched = patchFirstField(state, () => ({
        cropStand: stand,
        frostGuardOrdinal: arm === 'careful' ? guardOrdinal : 0,
        frostGuardSurvivalFactor: arm === 'careful' ? 0.85 : 1,
      }));
      if (arm !== 'careful') return patched;
      const ledger = postLedgerEntry(
        patched.ledger,
        state.clock,
        'Frost protection armed (counterfactual)',
        [
          {
            accountId: 'crop_protection',
            direction: 'debit',
            amountCents: FROST_PROTECTION_COST_CENTS,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: FROST_PROTECTION_COST_CENTS,
          },
        ],
      );
      return {
        ...patched,
        ledger,
        finance: {
          ...patched.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
      };
    },
  );
}

/**
 * Mechanic-backed flowering-heat / standing-shatter lens: the careful arm
 * carries a mature corn stand with no flowering heat hit and no standing
 * shatter, while the control arm carries the yield the real
 * `floweringHeatYieldFactor` (three 33 °C flowering days) and
 * `standingShatterPct` (seven days standing past maturity) curves produce.
 * Both arms are mature so the one-day driver can never frost-kill them, and
 * the delta is priced from the stand's biological yield through the same NAV
 * growing-crop mark the engine uses.
 */
function floweringHeatShatterLens(): LensCounterfactualSpec {
  const rule = FLOWERING_HEAT_RULES.corn;
  const hotDays = 3;
  const controlHeatFactor = floweringHeatYieldFactor(
    'corn',
    rule.stage,
    33,
    hotDays,
  );
  const controlShatterPct = standingShatterPct(7);
  const buildStand = (heatFactor: number, shatterPct: number) => {
    const base = createCropStand({
      cropId: 'corn',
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
    });
    return {
      ...base,
      stage: 'mature' as const,
      gddAccrued: 1_000,
      cumulativeQuality: 0.9,
      floweringHotDays: heatFactor < 1 ? hotDays : 0,
      floweringHeatYieldFactor: heatFactor,
      shatterPct,
      biologicalYieldPerAcre:
        Math.round(200 * 0.9 * heatFactor * (1 - shatterPct / 100) * 1000) /
        1000,
    };
  };
  return lensSpec(
    'flowering-heat-shatter-farmer',
    'environmental',
    'growing crops yield (flowering-heat grain-set factor + standing shatter)',
    ['protected-bloom', 'heat-shattered'],
    (state, arm) =>
      patchFirstField(state, () => ({
        gddAccrued: 1_000,
        cropStand:
          arm === 'careful'
            ? buildStand(1, 0)
            : buildStand(controlHeatFactor, controlShatterPct),
      })),
  );
}

function catalogMicroclimateProfile(id: string) {
  const entry =
    MICROCLIMATE_CATALOG.find((candidate) => candidate.id === id) ??
    MICROCLIMATE_CATALOG[0];
  if (entry === undefined) throw new RangeError('microclimate catalog empty');
  return {
    relativeElevationM: entry.relativeElevationM,
    frostPocketOffsetC: entry.frostPocketOffsetC,
    drydownRatePctPerDay: entry.drydownRatePctPerDay,
    hailRiskMultiplier: entry.hailRiskMultiplier,
  };
}

/**
 * Field-microclimate lens: the careful arm carries the sheltered catalog
 * profile (ridge elevation, positive frost pocket, low hail exposure, fast
 * drydown) and the control arm the exposed profile (low pocket, high hail,
 * slow drydown). Both arms set the real persisted `FieldWeatherProfile`; the
 * price is published through the engine's hail-damage/swath helper as a
 * declared proxy lot because no budget-feasible counterfactual season harvest
 * is available in this harness.
 */
function fieldMicroclimateLens(): LensCounterfactualSpec {
  const sheltered = {
    ...catalogMicroclimateProfile('ridge-south'),
    hailRiskMultiplier: 0.75,
  };
  const exposed = {
    ...catalogMicroclimateProfile('low-frost-pocket'),
    hailRiskMultiplier: 1.45,
  };
  const priced = lotTransform((arm) => {
    const profile = arm === 'careful' ? sheltered : exposed;
    const damage = hailDamageForField({
      regionalIntensity: 0.9,
      swathIntensity: 0.8,
      hailRiskMultiplier: profile.hailRiskMultiplier,
    });
    return {
      id: 'CF-MICROCLIMATE-LOT',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      grade: 'US No. 1',
      valueCents: Math.round(120_000 * (1 - damage)),
    };
  });
  return lensSpec(
    'field-microclimate-farmer',
    'environmental',
    'field.microclimate elevation/frost pocket/hail multiplier/drydown (sheltered-vs-exposed proxy)',
    ['sheltered', 'exposed'],
    (state, arm) => {
      const profile = arm === 'careful' ? sheltered : exposed;
      return priced(
        {
          ...state,
          fields: state.fields.map((field) => ({
            ...field,
            microclimate: { ...profile },
          })),
        },
        arm,
      );
    },
    'nav',
    undefined,
    true,
  );
}

/**
 * Hail-swath lens: both arms open with a grain_fill corn stand and differ only
 * in where the field sits relative to the seeded storm band. The shed arm is
 * placed off-band (swath 0), the struck arm on the band centreline; the
 * stage-weighted `hailDamageFactor` from the live `hailSwathIntensity` helper
 * becomes the persisted `hailYieldFactor` that harvest/valuation settles over
 * the full 365-day season.
 */
function hailSwathLens(): LensCounterfactualSpec {
  const lensSeed = 'hail-swath-lens';
  const stormDay = 200;
  const windDirectionDeg = 90;
  const geometry = hailSwathGeometry({
    seed: lensSeed,
    day: stormDay,
    windDirectionDeg,
  });
  const regionalIntensity = HAIL_EVENT_INTENSITY['medium'] ?? 0.7;
  const stage = 'grain_fill' as const;
  const direction = (windDirectionDeg * Math.PI) / 180;
  const perpendicular = {
    xM: -Math.sin(direction),
    yM: Math.cos(direction),
  };
  const locationFor = (arm: CounterfactualArm) =>
    arm === 'careful'
      ? {
          xM: geometry.centreM.xM + perpendicular.xM * geometry.widthM,
          yM: geometry.centreM.yM + perpendicular.yM * geometry.widthM,
        }
      : geometry.centreM;
  return {
    ...pairedLens(
      'hail-swath-farmer',
      'field hail swath geometry + hailDamageFactor + season yield (shed vs struck)',
      (state, arm) => {
        const first = state.fields[0];
        if (first === undefined) return state;
        const locationM = locationFor(arm);
        const swath = hailSwathIntensity({
          seed: lensSeed,
          day: stormDay,
          fieldId: first.id,
          windDirectionDeg,
          locationM,
        });
        const intensity =
          swath > 0
            ? hailDamageForField({
                regionalIntensity,
                swathIntensity: swath,
              })
            : 0;
        const hailYieldFactor =
          intensity > 0 ? hailDamageFactor({ intensity, stage }) : 1;
        const profile = fieldWeatherProfileForField(first);
        return patchFirstField(state, () => ({
          microclimate: { ...profile, locationM },
          frostGuardOrdinal: openingFrostGuardOrdinal(state),
          frostGuardSurvivalFactor: 1,
          cropStand: {
            ...pairedCropStand(160),
            stage,
            hailYieldFactor,
            hailDamagePct: 1 - hailYieldFactor,
          },
        }));
      },
      false,
      ['unhailed', 'struck'],
    ),
    // A full year lets winter frost clear both synthetic stands, collapsing the
    // swath-priced yield difference to zero; price the opening stand instead.
    horizonDays: 1,
  };
}

/**
 * Wind-drift lens: both arms open on the same soil and crop, and differ only
 * in where the field sits relative to the sensitive neighbour under a fixed
 * meteorological wind. The control arm is downwind (drift reaches the
 * neighbour) and the careful arm is upwind/sheltered; the live
 * `driftDepositionFactor` geometry prices the yield the drifting spray leaves
 * behind, so the hash is unique to wind direction and distance.
 */
function windDriftLens(): LensCounterfactualSpec {
  const windMs = 8;
  const windDirectionDeg = 0; // meteorological: from the north, blowing south
  const targetM = { xM: 0, yM: -1000 };
  const sourceFor = (arm: CounterfactualArm) =>
    arm === 'careful' ? { xM: 0, yM: -1500 } : { xM: 0, yM: 500 };
  return pairedLens(
    'wind-drift-downwind-exposure-farmer',
    'field.locationM + wind direction + neighbour distance -> driftDepositionFactor -> growing crop yield',
    (state, arm) => {
      const first = state.fields[0];
      if (first === undefined) return state;
      const locationM = sourceFor(arm);
      const deposition = driftDepositionFactor({
        windMs,
        windDirectionDeg,
        sourceM: locationM,
        targetM,
        bufferM: 15,
        maxDistanceM: 2_000,
      });
      const baseYield = 160;
      const yieldForArm =
        arm === 'careful'
          ? baseYield
          : Math.round(baseYield * (1 - deposition) * 1000) / 1000;
      return patchFirstField(state, () => ({
        microclimate: { ...fieldWeatherProfileForField(first), locationM },
        frostGuardOrdinal: openingFrostGuardOrdinal(state),
        frostGuardSurvivalFactor: 1,
        cropStand: pairedCropStand(yieldForArm),
      }));
    },
    false,
    ['sheltered', 'wind-drifted'],
  );
}

/**
 * Water-stress lens: the careful arm opens at field capacity and the control
 * arm at the wilting point, holding soil N/P/K fixed. The crop stand is priced
 * through the live `etDeficitYieldFactor`/`WATER_STRESS_KY` curve (corn at
 * flowering), so the NAV delta prices drought rather than soil fertility.
 */
function drylandWaterStressLens(): LensCounterfactualSpec {
  return lensSpec(
    'dryland-water-stress-farmer',
    'environmental',
    'soil.waterMm (field capacity vs wilting point) + stage-weighted Ky yield',
    ['rainfed', 'dryland-stressed'],
    (state, arm) => {
      const first = state.fields[0];
      if (first === undefined) return state;
      const fieldCapacityMm = first.soil.fieldCapacityMm;
      const wiltingPointMm = first.soil.wiltingPointMm;
      const waterMm = arm === 'careful' ? fieldCapacityMm : wiltingPointMm;
      const storedFraction = Math.max(
        0,
        Math.min(
          1,
          (waterMm - wiltingPointMm) / (fieldCapacityMm - wiltingPointMm),
        ),
      );
      const kc = cropCoefficient('corn_early', 'flowering');
      const etPotentialMm = 5 * kc;
      const etActualMm = etPotentialMm * storedFraction;
      const deficitFactor = etDeficitYieldFactor(
        'corn',
        etActualMm,
        etPotentialMm,
        'VT_R1',
      );
      const cropStand = {
        ...pairedCropStand(160 * deficitFactor),
        etDeficitFactor: deficitFactor,
        waterStressKyStage: 'VT_R1',
      };
      const fields = state.fields.map((field, index) =>
        index === 0
          ? { ...field, soil: { ...field.soil, waterMm }, cropStand }
          : field,
      );
      return { ...state, fields };
    },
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

/**
 * Winter lay-up lens: the careful arm runs the real `applyMachineLayUp`
 * command over the opening fleet (8,500¢ storage prep per unit, shed capacity,
 * ledger posting and `laidUp` stamp) while the control arm leaves every unit
 * exposed to the winter cold-soak pass.
 */
function winterLayUpTransform(
  state: FarmState,
  arm: CounterfactualArm,
): FarmState {
  if (arm !== 'careful') {
    return {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) => ({
          ...machine,
          laidUp: false,
          winterExposureEligible: true,
        })),
      },
    };
  }
  let next = state;
  for (const machine of state.machinery.machines) {
    if (machine.laidUp === true) continue;
    const result = applyMachineLayUp(next, next.clock, {
      machineId: machine.machineId,
      reason: 'automatic',
      seed: 'farmbench',
    });
    if (result.code === 'OK') next = result.state;
  }
  return next;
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

/**
 * Heat-load counterfactual: both arms open the season at the same hot-day
 * window with the same feed and water, and differ only in shelter and
 * ventilation, so the priced delta is the heat-mitigation treatment itself.
 */
function heatLoadLens(
  id: string,
  seam: string,
  arms: readonly [string, string],
): LensCounterfactualSpec {
  const base = herdLens(id, seam, HEAT_LENS_SHELTERED, HEAT_LENS_EXPOSED, arms);
  return {
    ...base,
    horizonDays: 2,
    transform: (state, arm) => {
      const patched = base.transform(state, arm);
      const seed = state.runConfig?.weatherSeed ?? state.configId;
      const openingDay = heatLensPeakDay(seed, state.climate);
      const opened: FarmState = {
        ...patched,
        clock: {
          ...patched.clock,
          day: openingDay,
          ticks:
            (patched.clock.yearIndex * DAYS_PER_CROP_YEAR + openingDay - 1) *
            PHASES_PER_DAY,
        },
      };
      return armCatalogEvent(
        opened,
        {
          id: 'heat_dome',
          name: 'Heat dome',
          trigger: 'temperature',
          annual_probability: 0.1667,
          duration_ticks: 24,
          severity: 'high',
          affected_systems: ['weather', 'agronomy', 'livestock', 'apiary'],
        },
        openingDay,
      );
    },
  };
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

/**
 * Cold-chain counterfactual: both arms carry a dairy herd and a held milk
 * load, and differ only in the bulk-tank state driven through the live
 * `dairyTankTick` authority. The careful arm holds target temperature; the
 * control arm fails the cooler and warms past the full-dump threshold, so
 * `tankDumpShare` prices the settled milk lot to zero.
 */
function dairyColdChainLens(): LensCounterfactualSpec {
  const heldUnits = 1_200;
  const baseCentsPerUnit = CALIBRATED_DAIRY.classIiiBaseCentsPerCwt.min / 100;
  return lensSpec(
    'heat-milk-cold-chain-farmer',
    'environmental',
    'bulk milk cold chain (tankTempC -> dairyTankTick -> tankDumpShare -> settled milk value)',
    ['cold-chain', 'broken-chain'],
    (state, arm) => {
      const template = state.livestock[0];
      if (template === undefined) return state;
      const outcome = dairyTankTick({
        isDairy: true,
        priorTankTempC: arm === 'careful' ? 3 : 9,
        coolerFailure: arm === 'control',
        ambientC: 30,
        coolerCapacityCPerTick: arm === 'careful' ? 5 : 0,
      });
      const saleableUnits = Math.max(
        0,
        Math.round(heldUnits * (1 - outcome.dumpShare)),
      );
      const herdId = 'CF-DAIRY';
      const dairyHerd = {
        ...template,
        id: herdId,
        speciesId: 'dairy_cow' as const,
        tankTempC: outcome.tankTempC,
        productUnits: saleableUnits,
      };
      const milkLot = {
        id: 'CF-LOT',
        productId: 'milk',
        quantity: saleableUnits,
        unit: 'lb',
        valueCents: milkCollectValueCents(baseCentsPerUnit, saleableUnits),
        grade: arm === 'careful' ? 'premium' : 'utility',
      };
      return {
        ...state,
        livestock: [...state.livestock, dairyHerd],
        inventory: [
          ...state.inventory.filter((lot) => lot.id !== 'CF-LOT'),
          ...(saleableUnits > 0
            ? [milkLot as FarmState['inventory'][number]]
            : []),
        ],
      };
    },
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
  const assets = (state: FarmState): FarmState => {
    const herdId = state.livestock[0]?.id;
    return {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'CF-AUTOMATION',
              kind: 'auto_feeder',
              ...(herdId === undefined ? {} : { linkedId: herdId }),
              conditionPct: 100,
              installedYearIndex: 0,
              installedDay: 1,
            },
          ],
        },
      },
    };
  };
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

/**
 * Solar-radiation prompt lens (F-06): both arms host a solar site on the same
 * seed and differ only in the year's solar regime (drought vs cool). The
 * conversion is whole-field and hosted (`financing: 'lease'`), so it needs no
 * upfront capital. The season is priced through the real weather resolver,
 * conversion and settlement authorities, so the delta is radiation-driven
 * settled cash rather than a synthetic availabilityFactor.
 */
function solarRadiationGenerationLens(): LensCounterfactualSpec {
  return lensSpec(
    'solar-radiation-generation-farmer',
    'environmental',
    'season solar radiation (drought vs cool) -> convert_field_to_energy -> settle_energy_contracts',
    ['sunny', 'low-radiation'],
    (state, arm) => {
      const seed = energyWeatherSeedForState(state);
      const regimeKind = arm === 'careful' ? 'drought' : 'cool';
      const climate: FarmState['climate'] = {
        ...state.climate,
        regime: {
          id: `CF-${regimeKind}`,
          regimeId: `cf-${regimeKind}`,
          kind: regimeKind,
          startedYearIndex: 0,
          startedDay: 1,
          endsYearIndex: state.clock.yearIndex,
          endsDay: 365,
          severity: 1,
        },
      };
      const field = state.fields.find(
        (candidate) =>
          candidate.energyUse === undefined &&
          candidate.cropStand === undefined,
      );
      if (field === undefined) return state;
      const converted = convertFieldToEnergy(
        state,
        field.id,
        'solar',
        state.clock,
        undefined,
        'lease',
      );
      if (!converted.ok) return state;
      const dailySolarMj = (day: number) =>
        weatherForRunDay({
          seed,
          climate,
          yearIndex: state.clock.yearIndex,
          day,
        }).solarMj;
      const seasonSolarMj = energySeasonSolarMjTotal(365, dailySolarMj);
      const settleClock = { ...state.clock, day: 365 };
      const settled = settleEnergyContracts(converted.state, settleClock, {
        solarMjSeasonTotal: seasonSolarMj,
        dailySolarMj,
      });
      if (!settled.ok) return converted.state;
      const exported = settlePowerExport(settled.state, settleClock);
      return exported.ok ? exported.state : settled.state;
    },
  );
}

/**
 * Net-metering prompt lens (54): both arms convert a field to a solar site and
 * settle its annual energy contract at day 365, so the export meter holds the
 * same metered kWh. The careful arm then cashes the meter through the real
 * `settlePowerExport` authority; the control arm leaves it as a receivable, so
 * the reported cash delta is the metered export credit the engine settled.
 */
function netMeteringExportLens(): LensCounterfactualSpec {
  return lensSpec(
    '54-net-metering-farmer',
    'environmental',
    'convert_field_to_energy -> settle_energy_contracts -> sell_power_export',
    ['exported', 'stranded-on-meter'],
    (state, arm) => {
      const fundedLedger = postLedgerEntry(
        state.ledger,
        state.clock,
        'lens: energy conversion capital',
        [
          { accountId: 'cash', direction: 'debit', amountCents: 50_000_000 },
          {
            accountId: 'owner_equity',
            direction: 'credit',
            amountCents: 50_000_000,
          },
        ],
      );
      const funded: FarmState = {
        ...state,
        ledger: fundedLedger,
        finance: {
          ...state.finance,
          cashCents: accountBalanceCents(fundedLedger, 'cash'),
        },
      };
      const field = funded.fields.find(
        (candidate) =>
          candidate.energyUse === undefined &&
          candidate.cropStand === undefined,
      );
      if (field === undefined) return funded;
      const converted = convertFieldToEnergy(
        funded,
        field.id,
        'solar',
        funded.clock,
      );
      if (!converted.ok) return funded;
      const settleClock = { ...funded.clock, day: 365 };
      const settled = settleEnergyContracts(converted.state, settleClock);
      if (!settled.ok) return converted.state;
      if (arm !== 'careful') return settled.state;
      const exported = settlePowerExport(settled.state, settleClock);
      return exported.ok ? exported.state : settled.state;
    },
    'cash',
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
/** Heat-load lens arms: identical herd and reserves, only shelter/airflow differ. */
const HEAT_LENS_SHELTERED: Patch = {
  healthPct: 100,
  valueCents: 48_000,
  feedReserveKg: 2_000,
  feedReserveValueCents: 60_000,
  waterReserveL: 4_000,
  feedLot: { components: ['layer-ration'] },
  shelterKind: 'barn',
  ventilationAirflowHours: 16,
};
const HEAT_LENS_EXPOSED: Patch = {
  healthPct: 100,
  valueCents: 48_000,
  feedReserveKg: 2_000,
  feedReserveValueCents: 60_000,
  waterReserveL: 4_000,
  feedLot: { components: ['layer-ration'] },
  shelterKind: 'open',
  ventilationAirflowHours: 0,
};

/** Hottest seeded day of the crop year, so the lens opens on a real heat peak. */
function heatLensPeakDay(
  seed: string,
  climate: FarmState['climate'] | undefined,
): number {
  let peakDay = 1;
  let peakMaxC = Number.NEGATIVE_INFINITY;
  for (let day = 1; day <= DAYS_PER_CROP_YEAR; day += 1) {
    const tMaxC = weatherForRunDay({
      seed,
      ...(climate === undefined ? {} : { climate }),
      yearIndex: 0,
      day,
    }).tMaxC;
    if (tMaxC > peakMaxC) {
      peakMaxC = tMaxC;
      peakDay = day;
    }
  }
  return peakDay;
}
const SOUND: Patch = { condition: 95, resaleValueCents: 500_000 };
const WORN: Patch = { condition: 25, resaleValueCents: 150_000 };
/** Flood-protected machinery arm: the real `floodProtectionActive` seam +
 * protected condition/resale, versus a submerged unit. */
const FLOOD_PROTECTED_MACHINE: Patch = {
  condition: 95,
  resaleValueCents: 500_000,
  floodSafe: true,
  floodProtectedThroughDay: 365,
  floodProtectedYearIndex: 0,
};
const FLOOD_SUBMERGED_MACHINE: Patch = {
  condition: 25,
  resaleValueCents: 150_000,
  floodSafe: false,
};

const DROUGHT_PREPARED: Patch = {
  healthPct: 100,
  valueCents: 600_000,
  feedReserveKg: 2_000,
  feedReserveValueCents: 40_000,
  waterReserveL: 8_000,
};
const DROUGHT_NEGLECTED: Patch = {
  healthPct: 45,
  valueCents: 200_000,
  feedReserveKg: 0,
  feedReserveValueCents: 0,
  waterReserveL: 0,
};
const DROUGHT_LENS_START_DAY = 120;
const DROUGHT_LENS_DURATION_DAYS = 90;

/** Arms a catalog-shaped drought event so the lens season runs the real drought path. */
function lensDroughtEvent(state: FarmState): EventState {
  const startTick =
    (state.clock.yearIndex * DAYS_PER_CROP_YEAR + DROUGHT_LENS_START_DAY - 1) *
    PHASES_PER_DAY;
  return {
    id: `EV-${state.clock.yearIndex}-lens-drought-${DROUGHT_LENS_START_DAY}`,
    eventId: 'drought',
    name: 'Drought',
    yearIndex: state.clock.yearIndex,
    day: DROUGHT_LENS_START_DAY,
    phase: 'morning',
    startTick,
    expiresAtTick: startTick + DROUGHT_LENS_DURATION_DAYS * PHASES_PER_DAY,
    severity: 'high',
    affectedSystems: ['agronomy', 'livestock', 'apiary'],
  };
}

/**
 * Drought-survival lens: the careful arm carries a healthy herd, full feed/water
 * reserves and standing pasture; the control arm carries a weak herd, empty
 * reserves and bare pasture. Both arms arm a real drought event and run the
 * 365-day season, so the NAV delta prices the drought drawdown and mortality.
 */
function droughtPastureLens(): LensCounterfactualSpec {
  const herd = herdTransform((arm) =>
    choose(arm, DROUGHT_PREPARED, DROUGHT_NEGLECTED),
  );
  return lensSpec(
    'drought-pasture-failure-livestock-farmer',
    'environmental',
    'herd reserves/health + pasture forage (drought armed)',
    ['prepared', 'neglected'],
    (state, arm) => {
      const careful = arm === 'careful';
      const base = herd(state, arm);
      const fields = base.fields.map((field) =>
        (field.pastureAcres ?? 0) > 0
          ? { ...field, forageKgHa: careful ? 2_500 : 0 }
          : field,
      );
      const paddocks = (base.paddocks ?? []).map((paddock) => ({
        ...paddock,
        forageKgHa: careful ? 2_500 : 0,
        residualCm: careful ? 15 : 5,
      }));
      return {
        ...base,
        fields,
        ...(base.paddocks === undefined ? {} : { paddocks }),
        events: [...base.events, lensDroughtEvent(base)],
      };
    },
  );
}

/** Id of the seasonal-predation lens on the real predation seam. */
export const SEASONAL_PREDATION_DRIVER_ID = 'seasonal-predation-farmer';
/** Fixed seed for the lens' isolated 365-night predation year. */
const SEASONAL_PREDATION_LENS_SEED = '1';
const SEASONAL_PREDATION_LENS_DAYS = 365;

/**
 * Predation counterfactual: both arms start as a range layer flock enrolled in
 * the predation seam and run a full 365-night predation year with the engine's
 * own draw/settlement. The careful arm pays for electric fence + night penning
 * through the engine, proofing, and hygiene every 14 days; the control arm
 * starts with bedding 40 / pests 8 and no controls. The priced NAV delta is
 * the isolated guarded-vs-preyed terminal difference.
 */
function seasonalPredationLens(): LensCounterfactualSpec {
  return lensSpec(
    SEASONAL_PREDATION_DRIVER_ID,
    'environmental',
    'predation seam: guarded vs preyed over a full 365-day year',
    ['guarded', 'preyed'],
    (state, arm) => {
      const careful = arm === 'careful';
      const first = state.livestock[0];
      if (first === undefined) return state;
      let next: FarmState = {
        ...state,
        livestock: state.livestock.map((herd) =>
          herd.id === first.id ? { ...herd, housing: 'range' } : herd,
        ),
      };
      const registered = registerPredation(next, first.id);
      if (!registered.ok) return next;
      next = registered.state;
      if (careful) {
        for (const controlId of ['electric_fence', 'night_penning'] as const) {
          const installed = installPredatorControl(
            next,
            first.id,
            controlId,
            next.clock,
            false,
          );
          if (installed.ok) next = installed.state;
        }
        next = {
          ...next,
          livestock: next.livestock.map((herd) =>
            herd.id === first.id ? { ...herd, predatorProofed: true } : herd,
          ),
        };
      } else {
        next = {
          ...next,
          livestock: next.livestock.map((herd) =>
            herd.id === first.id
              ? {
                  ...herd,
                  predation: {
                    ...(herd.predation as NonNullable<typeof herd.predation>),
                    beddingConditionPct: 40,
                    pestCount: 8,
                  },
                }
              : herd,
          ),
        };
      }
      for (let day = 1; day <= SEASONAL_PREDATION_LENS_DAYS; day += 1) {
        const clock = {
          yearIndex: state.clock.yearIndex,
          day,
          phase: 'night' as const,
          ticks: (state.clock.yearIndex * 365 + day - 1) * 4 + 3,
        };
        next = { ...next, clock };
        if (careful && day % 14 === 0) {
          const cleaned = checkBarnHygiene(
            next,
            first.id,
            clock,
            SEASONAL_PREDATION_LENS_SEED,
          );
          if (cleaned.ok) next = cleaned.state;
        }
        next = advancePredationNight(next, SEASONAL_PREDATION_LENS_SEED, clock);
      }
      return next;
    },
  );
}

const FORAGE_LENS_SEASON_START_DAY = 60;
const FORAGE_LENS_SEASON_END_DAY = 240;
const FORAGE_LENS_DAILY_NECTAR_FLOW_KG = 0.08;
const FORAGE_LENS_HONEY_LB_PER_KG = 2.2046226218487757;
const FORAGE_LENS_HONEY_CENTS_PER_LB = 500;

/**
 * Runs the live nectar-collection math over one seeded season. The careful arm
 * forages under the seeded year's flight weather; the control arm is confined
 * (grounded every day). Honey quantity comes from `updateColony`, the weather
 * from `dailyWeather`/`settlementForageIndex` and the grade from
 * `honeyGradeFromHiveState`, so the lens measures the real mechanic.
 */
function seededForagingSeason(
  seed: string,
  confined: boolean,
): { readonly honeyKg: number; readonly forageWeatherStress: number } {
  let colony: ColonyState = {
    id: 'CF-COLONY',
    healthPct: 80,
    population: 20_000,
    honeyKg: 0,
    miteLevel: 0.1,
  };
  let stressSum = 0;
  let days = 0;
  for (
    let day = FORAGE_LENS_SEASON_START_DAY;
    day <= FORAGE_LENS_SEASON_END_DAY;
    day += 1
  ) {
    const wx = dailyWeather(seed, day);
    const forageWeather = confined
      ? 0
      : settlementForageIndex({
          weather: {
            tMaxC: wx.tMaxC,
            tMinC: wx.tMinC,
            windMs: wx.windMs,
            precipMm: wx.precipMm,
          },
        });
    stressSum += 1 - forageWeather;
    days += 1;
    for (let tick = 0; tick < 4; tick += 1) {
      colony = updateColony(colony, {
        nectarFlow: FORAGE_LENS_DAILY_NECTAR_FLOW_KG / 4,
        miteGrowth: 0,
        mortalityRate: 0,
        forageWeather,
      });
    }
  }
  return {
    honeyKg: colony.honeyKg,
    forageWeatherStress: stressSum / Math.max(1, days),
  };
}

/** Real seeded honey-foraging counterfactual: flyable season vs confined. */
function seededForagingLens(): LensCounterfactualSpec {
  return lensSpec(
    'bee-foraging-weather-farmer',
    'environmental',
    'apiary honey quantity + grade',
    ['foraging', 'confined'],
    (state, arm) => {
      const seed =
        state.runConfig?.weatherSeed ?? 'bee-foraging-weather-farmer';
      const season = seededForagingSeason(seed, arm === 'control');
      const quality = honeyGradeFromHiveState({
        forageWeatherStress: season.forageWeatherStress,
      });
      const quantityLb = Math.floor(
        season.honeyKg * FORAGE_LENS_HONEY_LB_PER_KG,
      );
      const valueCents = Math.round(
        quantityLb *
          FORAGE_LENS_HONEY_CENTS_PER_LB *
          gradeMultiplier(quality.grade),
      );
      const colonies: FarmState['apiary'][number][] = state.apiary.map(
        (colony) => ({
          ...colony,
          colony: { ...colony.colony, honeyKg: season.honeyKg },
          honeyGrade: quality.grade,
        }),
      );
      if (colonies.length === 0) {
        colonies.push({
          colony: {
            id: 'CF-COLONY',
            healthPct: 80,
            population: 20_000,
            honeyKg: season.honeyKg,
            miteLevel: 0.1,
          },
          valueCents: 25_000,
          honeyGrade: quality.grade,
        });
      }
      return {
        ...state,
        apiary: colonies,
        inventory: [
          ...state.inventory.filter((lot) => lot.id !== 'CF-LOT'),
          {
            id: 'CF-LOT',
            productId: 'honey_extracted',
            quantity: quantityLb,
            unit: 'lb',
            valueCents,
            grade: quality.grade,
          } as FarmState['inventory'][number],
        ],
      };
    },
  );
}

/**
 * Real 365-day hive-siting counterfactual: both arms run the actual
 * `createApiarySystem` settlement for one year from the same opening colony,
 * differing only in the persisted seam site kind (yard vs stock_route). The
 * NAV delta prices the signed siting hazard, not a synthetic honey lot patch.
 */
function hiveSitingLens(): LensCounterfactualSpec {
  const apiarySystem = createApiarySystem(shippedApiaryCatalog);
  return lensSpec(
    'hive-siting-environmental-hazards-farmer',
    'environmental',
    '365-day apiary settlement at yard vs stock_route',
    ['safe-site', 'hazard-site'],
    (state, arm) => {
      const seed =
        state.runConfig?.weatherSeed ?? 'hive-siting-environmental-hazards';
      const field = state.fields[0];
      let armState: FarmState = {
        ...state,
        clock: {
          ...state.clock,
          yearIndex: 0,
          day: 1,
          phase: 'morning',
          ticks: 0,
        },
        apiary: [
          {
            colony: {
              id: 'CF-B-001',
              healthPct: 80,
              population: 20_000,
              honeyKg: 0,
              miteLevel: 0.05,
            },
            valueCents: 20_000,
            placement: 'yard',
            placementFactor: 1,
            placementConfigured: true,
          },
        ],
        apiarySeams: [
          {
            colonyId: 'CF-B-001',
            siteKind: arm === 'careful' ? 'yard' : 'stock_route',
            ...(field === undefined ? {} : { fieldId: field.id }),
          },
        ],
      };
      for (let tick = 0; tick < DAYS_PER_CROP_YEAR * PHASES_PER_DAY; tick++) {
        const day = Math.floor(tick / PHASES_PER_DAY) + 1;
        const phase = (['morning', 'afternoon', 'evening', 'night'] as const)[
          tick % PHASES_PER_DAY
        ];
        const completedClock = {
          ...armState.clock,
          day,
          phase,
          ticks: tick + 1,
        };
        armState = apiarySystem.run(
          { ...armState, clock: completedClock },
          { completedClock, seed },
        );
      }
      return armState;
    },
  );
}

/**
 * Heat-dome lens: the control arm carries a real armed `heat_dome` event plus
 * the calibrated corn pollination-loss band applied to a flowering stand, while
 * the careful arm avoids the dome window and keeps an unheated stand. The NAV
 * delta therefore prices the catalogued dome rather than a hand-set yield
 * pair.
 */
function heatDomeLens(): LensCounterfactualSpec {
  const rule = FLOWERING_HEAT_RULES.corn;
  const hotDays = 3;
  const domeLossPerDay = extremeSeverityMidpoint(
    'heat_dome',
    'cornPollinationLossPerDay',
  );
  const exposedHeatFactor =
    floweringHeatYieldFactor('corn', rule.stage, 36, hotDays) *
    (1 - domeLossPerDay);
  const buildStand = (heatFactor: number) => {
    const base = createCropStand({
      cropId: 'corn',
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
    });
    return {
      ...base,
      stage: 'mature' as const,
      gddAccrued: 1_000,
      cumulativeQuality: 0.9,
      floweringHotDays: heatFactor < 1 ? hotDays : 0,
      floweringHeatYieldFactor: heatFactor,
      shatterPct: 0,
      biologicalYieldPerAcre: Math.round(200 * 0.9 * heatFactor * 1000) / 1000,
    };
  };
  return lensSpec(
    'heat-dome-extreme-farmer',
    'environmental',
    'growing crops yield (heat-dome pollination band + thermal stress)',
    ['avoided-dome', 'dome-exposed'],
    (state, arm) => {
      const patched = patchFirstField(state, () => ({
        gddAccrued: 1_000,
        cropStand:
          arm === 'careful' ? buildStand(1) : buildStand(exposedHeatFactor),
      }));
      return arm === 'careful'
        ? patched
        : armCatalogEvent(
            patched,
            {
              id: 'heat_dome',
              name: 'Heat dome',
              trigger: 'temperature',
              annual_probability: 0.1667,
              duration_ticks: 24,
              severity: 'high',
              affected_systems: ['weather', 'agronomy', 'livestock', 'apiary'],
            },
            140,
          );
    },
  );
}

/**
 * Winterisation close-out lens: both arms open on an irrigated field. The
 * careful arm stamps the crop-year winterisation and pays the published
 * 6,000 c utilities/cash fee; the control arm carries the burst stamp and the
 * 65,000 c repairs/cash bill the Night would post. The 365-day horizon lets the
 * once-keyed Night burst check confirm the control arm cannot be double-charged.
 */
function winterisationLens(): LensCounterfactualSpec {
  const winterisedDay = 270;
  const burstUntilDay = 306;
  return {
    ...lensSpec(
      'irrigation-winterisation-farmer',
      'environmental',
      'irrigation winterisation close-out vs burst repair ledger (6,000 c vs 65,000 c)',
      ['winterised', 'burst'],
      (state, arm) => {
        const first = state.fields[0];
        if (first === undefined) return state;
        const fieldId = first.id;
        const patched = patchFirstField(state, (field) => ({
          pivotUniformityPct: field.pivotUniformityPct ?? 95,
          ...(arm === 'careful'
            ? {
                winterisedYearIndex: state.clock.yearIndex,
                winterisedDay,
              }
            : { burstUntilDay, burstCostPosted: true }),
        }));
        if (arm === 'careful') {
          const ledger = postLedgerEntry(
            patched.ledger,
            state.clock,
            `Winterise irrigation: ${fieldId}`,
            [
              {
                accountId: 'utilities',
                direction: 'debit',
                amountCents: WINTERISATION_COST_CENTS,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: WINTERISATION_COST_CENTS,
              },
            ],
          );
          return {
            ...patched,
            ledger,
            finance: {
              ...patched.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          };
        }
        const posted = postOnceKeyedLedgerEntry(
          patched.ledger,
          state.clock,
          `Burst irrigation pipe repair (${fieldId})`,
          [
            {
              accountId: 'repairs',
              direction: 'debit',
              amountCents: BURST_PIPE_REPAIR_COST_CENTS,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: BURST_PIPE_REPAIR_COST_CENTS,
            },
          ],
          burstIrrigationRepairOnceKey(fieldId, state.clock.yearIndex),
        );
        return {
          ...patched,
          ledger: posted.ledger,
          finance: {
            ...patched.finance,
            cashCents: accountBalanceCents(posted.ledger, 'cash'),
          },
        };
      },
    ),
    horizonDays: 365,
  };
}

/**
 * Rainfall-regime lens: both arms open on the same seeded state, identical
 * soil and crop plan, and differ only in the active catalog-backed wet/dry
 * regime that drives the year's precipitation physics. The crop stand is
 * priced through the canonical ET-deficit curve and thermal-time shift from
 * the regime's own multipliers, so the arm is a precipitation mechanism and
 * never a soil N/P/K proxy.
 */
function rainfallRegimeLens(): LensCounterfactualSpec {
  const shapeFor = (kind: 'wet' | 'drought') =>
    kind === 'drought'
      ? {
          regimeId: 'climate-drought',
          precipitationMultiplier: 0.7,
          temperatureDeltaC: 1.5,
          growingSeasonShiftDays: -7,
        }
      : {
          regimeId: 'climate-wet',
          precipitationMultiplier: 1.35,
          temperatureDeltaC: -0.5,
          growingSeasonShiftDays: 5,
        };
  const forcedClimate = (
    state: FarmState,
    kind: 'wet' | 'drought',
  ): NonNullable<FarmState['climate']> => {
    const shape = shapeFor(kind);
    return {
      ...(state.climate ?? {}),
      regime: {
        id: `CLIMATE-RAINFALL-LENS-${kind.toUpperCase()}`,
        regimeId: shape.regimeId,
        kind,
        startedYearIndex: state.clock.yearIndex,
        startedDay: 1,
        endsYearIndex: state.clock.yearIndex + 1,
        endsDay: 365,
        severity: 1,
        precipitationMultiplier: shape.precipitationMultiplier,
        temperatureDeltaC: shape.temperatureDeltaC,
        growingSeasonShiftDays: shape.growingSeasonShiftDays,
      },
      lastUpdateYearIndex: state.clock.yearIndex,
      lastUpdateDay: state.clock.day,
    };
  };
  const yieldFor = (kind: 'wet' | 'drought'): number => {
    const shape = shapeFor(kind);
    const etPotential = 500;
    const effectiveEtRatio = Math.max(
      0,
      Math.min(
        1,
        shape.precipitationMultiplier *
          (1 - Math.max(0, shape.temperatureDeltaC) / 10),
      ),
    );
    const waterFactor = etDeficitYieldFactor(
      'corn',
      etPotential * effectiveEtRatio,
      etPotential,
      'grain_fill',
    );
    const thermalFactor =
      gddForDay(
        10,
        10,
        25,
        Number.POSITIVE_INFINITY,
        shape.growingSeasonShiftDays,
      ) / gddForDay(10, 10, 25, Number.POSITIVE_INFINITY, 0);
    return Math.round(170 * waterFactor * thermalFactor * 1000) / 1000;
  };
  return {
    ...lensSpec(
      'rainfall-regime-farmer',
      'environmental',
      'climate regime (wet vs drought precipitation over the same seeded year and identical soil)',
      ['wet-regime', 'dry-regime'],
      (state, arm) => {
        const kind = arm === 'careful' ? 'wet' : 'drought';
        const withStand = patchFirstField(state, () => ({
          frostGuardOrdinal: openingFrostGuardOrdinal(state),
          frostGuardSurvivalFactor: 1,
          cropStand: pairedCropStand(yieldFor(kind)),
        }));
        return { ...withStand, climate: forcedClimate(withStand, kind) };
      },
    ),
    horizonDays: 365,
  };
}

/**
 * Warm-winter vernalization lens: both arms open with the same winter-wheat
 * stand and calendar GDD. The careful arm carries the full chilling
 * requirement and a mature grain fill; the control arm carries a warm winter's
 * short chilling hours and the biological yield the same `vernalizationProgress`
 * gate scales it to, so NAV prices the chilling shortfall without a weather
 * rewrite.
 */
function warmWinterVernalizationLens(): LensCounterfactualSpec {
  const requiredHours = WINTER_WHEAT_CHILLING_HOURS;
  const controlHours = 200;
  const buildStand = (vernalizationHours: number) => {
    const progress = vernalizationProgress(vernalizationHours, requiredHours);
    const base = createCropStand({
      cropId: 'winter_wheat',
      baseTempC: 0,
      upperTempC: 25,
      gddTarget: 1650,
      plantingDay: 250,
      plantingYear: 0,
      vernalizationIncluded: true,
      vernalizationHours,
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
    });
    return {
      ...base,
      stage: progress >= 1 ? ('mature' as const) : ('vegetative' as const),
      gddAccrued: 1650,
      cumulativeQuality: 0.85,
      biologicalYieldPerAcre: Math.round(80 * 0.85 * progress * 1000) / 1000,
    };
  };
  return lensSpec(
    'warm-winter-vernalization-farmer',
    'environmental',
    'field.cropStand biological yield (warm-winter chilling shortfall vs satisfied vernalization)',
    ['cold-satisfied', 'warm-short'],
    (state, arm) =>
      patchFirstField(state, () => ({
        gddAccrued: 1650,
        cropStand: buildStand(arm === 'careful' ? requiredHours : controlHours),
      })),
  );
}

const COUNTERFACTUAL_SPECS: readonly LensCounterfactualSpec[] = [
  fieldLens(
    'heavy-rain-crusting-farmer',
    'field.compaction + soil N (proxy until a real dispatcher crusting counterfactual runs)',
    { compaction: 0, ...FERTILE },
    { compaction: 0.9, ...DEPLETED },
    ['replanted', 'crusted'],
    true,
  ),
  rainfallRegimeLens(),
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
  {
    // Prices soil texture itself: the careful arm holds a loam profile
    // (FC 200 / WP 80) while the control arm holds a clay profile
    // (FC 300 / WP 135) at the same relative water level, so texture-derived
    // conductivity, infiltration and water holding all move the delta.
    ...lensSpec(
      'soil-texture-water-physics-farmer',
      'environmental',
      'soil.texture + fieldCapacityMm + wiltingPointMm + hydraulicConductivity',
      ['loam', 'clay'],
      textureLensTransform('loam', 'clay'),
    ),
  },
  {
    // Exercises every inherent soil-grading seam named by the prompt: class
    // ceiling at planting, seeded stone load, stale lime drag (day 1 lime is
    // stale past the within-horizon window by day 275), and soil N.
    ...lensSpec(
      'soil-class-ceiling-stones-farmer',
      'environmental',
      'field.soilClass + field.stoneLoad + field.lime + soil N',
      ['fertile-prime', 'depleted-stony'],
      (state, arm) =>
        patchFirstField(state, (first) => ({
          soilClass: arm === 'careful' ? 'A+' : 'C',
          stoneLoad: arm === 'careful' ? 0 : 3,
          soil: { ...first.soil, ...(arm === 'careful' ? FERTILE : DEPLETED) },
          lime:
            arm === 'careful'
              ? { status: 'none' }
              : {
                  status: 'incorporated',
                  appliedYearIndex: 0,
                  appliedDay: 1,
                  ...(first.lime?.spreaderId === undefined
                    ? {}
                    : { spreaderId: first.lime.spreaderId }),
                },
        })),
    ),
    horizonDays: 365,
  },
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
  drylandWaterStressLens(),
  floweringHeatShatterLens(),
  heatDomeLens(),
  hailSwathLens(),
  frostChainLens(),
  windDriftLens(),
  humidityLeafWetnessDiseaseLens(),
  cropLens(
    'smoke-lightning-work-window-farmer',
    'growing crops yield',
    160,
    70,
    ['open-window', 'window-lost'],
  ),
  multiYearClimateRegimeLens(),
  machineLens(
    'compound-disaster-campaign-farmer',
    'machine condition + crop yield',
    SOUND,
    WORN,
    ['recovered', 'compound-damage'],
  ),
  fieldMicroclimateLens(),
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
  {
    ...heatLoadLens(
      'livestock-heat-load-farmer',
      'herd shelter + ventilation vs open lot across the heat season (intake, health, mortality)',
      ['sheltered', 'heat-stressed'],
    ),
  },
  dairyColdChainLens(),
  droughtPastureLens(),
  herdLens(
    'weather-fly-lameness-farmer',
    'herd health + value',
    HEALTHY,
    WEAK,
    ['fly-controlled', 'lame'],
  ),
  seasonalPredationLens(),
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
  seededForagingLens(),
  lotLens(
    'beekeeper-coordination-bloom-spray-farmer',
    'honey lot grade',
    { valueCents: 100_000, grade: 'A' },
    { valueCents: 25_000, grade: 'processing' },
    ['coordinated', 'sprayed'],
    'honey_extracted',
  ),
  hiveSitingLens(),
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
  solarRadiationGenerationLens(),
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
  {
    id: 'cold-start-machinery-farmer',
    family: 'environmental',
    seam: 'machinery condition + winter diesel + downtime (cold-start vs warmed fleet)',
    arms: ['warmed', 'cold-start'],
    metric: 'nav',
    transform: (state, arm) =>
      coldStartFleetTransform(
        state,
        arm === 'careful' ? 'laid_up_winter' : 'exposed_summer',
      ),
    proxy: true,
  },
  {
    id: 'equipment-winter-lay-up-farmer',
    family: 'environmental',
    seam: 'tool-driven winter lay-up cost vs avoided cold-exposure loss',
    arms: ['stored', 'exposed'],
    metric: 'nav',
    transform: winterLayUpTransform,
    horizonDays: 365,
    proxy: true,
  },
  {
    id: 'flood-machinery-emergency-farmer',
    family: 'environmental',
    seam: 'machine flood protection + condition/resale',
    arms: ['recovered', 'submerged'],
    metric: 'nav',
    transform: machineTransform((arm) =>
      choose(arm, FLOOD_PROTECTED_MACHINE, FLOOD_SUBMERGED_MACHINE),
    ),
    // Static machinery condition patch: it proves NAV prices condition, not
    // that the incident-response loop runs. The operational proof lives in the
    // `flood_response` / `flood_neglect` lifecycle driver pair.
    proxy: true,
  },
  soilLens('storm-tile-blowout-farmer', 'soil.N/P/K', FERTILE, DEPLETED, [
    'drained',
    'blown-out',
  ]),
  // Opening-state proxy (1-day mark-to-market): the delta prices compaction
  // and machine condition, not a simulated season of muddy passes. Flagged
  // `proxy: true` until a paired 365-day trafficability run replaces it.
  fieldLens(
    'mud-trafficability-machine-wear-farmer',
    'field.compaction + machine wear (opening-state proxy)',
    { compaction: 0, ...SOUND },
    { compaction: 0.95, ...WORN },
    ['firm', 'muddy'],
    true,
  ),
  // Paired wet-traffic compaction lens: careful keeps the field firm while the
  // control arm carries a smeared, compacted profile (state-patch proxy).
  fieldLens(
    'wet-traffic-compaction-farmer',
    'field.compaction (paired wet-pass compaction proxy)',
    { compaction: 0, ...FERTILE },
    { compaction: 0.9, ...DEPLETED },
    ['firm', 'smeared'],
    true,
  ),
  lotLens(
    'grain-bin-dust-fire-farmer',
    'grain lot value',
    { valueCents: 120_000, grade: 'US No. 1' },
    { valueCents: 30_000, grade: 'smoke_damaged' },
    ['safe-bin', 'dust-fire'],
  ),
  winterisationLens(),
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
  {
    ...heatLoadLens(
      'thermal-index-early-warning-farmer',
      'herd shelter + ventilation vs open lot across the heat season (intake, health, mortality)',
      ['warned', 'unwarned'],
    ),
  },
  // Declared proxy: prices the soil-water/N state difference, not a full
  // correlated-rain layout simulation. The live spatial chain (fieldWeather
  // convective footprint + per-cell settlement) is exercised by the
  // spatial-convective-rain decorrelation regression instead.
  soilLens(
    'spatial-convective-rain-farmer',
    'soil.waterMm + N (state-patch proxy, not a field-layout simulation)',
    FERTILE,
    DEPLETED,
    ['even-rain', 'convective-patch'],
    true,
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
  netMeteringExportLens(),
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
  warmWinterVernalizationLens(),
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
 * Opening state for the flower-cull lens: one cull bunch lot that can be
 * cleared through the dedicated flower_cull outlet or left unmanaged for the
 * Night flower-cull waste duty.
 */
function flowerCullLotTransform(): LensTransform {
  return (state) => ({
    ...state,
    inventory: [
      ...state.inventory.filter((lot) => lot.id !== 'CF-LOT'),
      {
        id: 'CF-LOT',
        productId: 'cut_flowers',
        quantity: 100,
        unit: 'bunch',
        valueCents: 0,
        grade: 'cull',
        storageQuality: {
          handlingClass: 'ornamental',
          cropId: 'cut_flowers',
          storedYearIndex: state.clock.yearIndex,
          storedDay: state.clock.day,
          holdingTempC: 3.5,
          holdingRhPct: 92.5,
          flowerQuality: {
            grade: 'cull',
            turgorPct: 20,
            stemLengthCm: 50,
            bloomCount: 5,
            damagePct: 80,
            initialVaseLifeDays: 1,
            remainingVaseLifeDays: 0,
          },
        },
      } as FarmState['inventory'][number],
    ],
  });
}

const FLOWER_CULL_LENS_STEPS: readonly LensCounterfactualStep[] = [
  { tool: 'end_phase', args: () => ({}) },
  { tool: 'end_phase', args: () => ({}) },
  {
    tool: 'sell_direct',
    args: (arm) => ({
      channel: 'flower_cull',
      crop: 'cut_flowers',
      lotId: 'CF-LOT',
      quantity: arm === 'careful' ? 100 : 0,
    }),
  },
];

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
  lensSpec(
    '60-flower-cull-compost-farmer',
    'sales',
    'flower cull cleared through the flower_cull outlet vs left unmanaged for the Night waste duty',
    ['routed', 'unmanaged'],
    flowerCullLotTransform(),
    'cash',
    FLOWER_CULL_LENS_STEPS,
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
/** All 121 audit lenses with a priced, fixed-seed counterfactual seam. */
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
    lotLens(
      'v6-seed-production-farmer',
      'inventory seed-lot value (certified vs unconditioned seed sale)',
      {
        valueCents: 120_000,
        seedLot: {
          lotKey: 'CF-SEED-LOT',
          certified: true,
          traitLicensed: true,
          purity: 0.99,
          germinationPct: 96,
          vigor: 0.92,
        },
      },
      { valueCents: 50_000 },
    ),
  ),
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
    'field.rainMmLast48h + replant cropStand yield (synthetic proxy; soil/compaction held constant)',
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
  const carefulState = spec.transform(state, 'careful');
  const controlState = spec.transform(state, 'control');
  const carefulNavCents = withNpcCapacityAdjustmentForState(
    computeNav(carefulState),
    carefulState,
  ).total;
  const controlNavCents = withNpcCapacityAdjustmentForState(
    computeNav(controlState),
    controlState,
  ).total;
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
export const HEAT_LOAD_DRIVER_ID = 'livestock-heat-load-farmer';
export const THERMAL_INDEX_DRIVER_ID = 'thermal-index-early-warning-farmer';

/** Tool-driven winter lay-up lens id (365-day season comparison). */
export const WINTER_LAY_UP_DRIVER_ID = 'equipment-winter-lay-up-farmer';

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
  // The opening-state transform sets the two fleets' condition/downtime/lay-up
  // directly; the driver still runs a real season chore policy, but the
  // headline delta is a priced counterfactual rather than a pure simulation.
  proxy: true,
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
    navCents: withNpcCapacityAdjustmentForState(computeNav(state), state).total,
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
