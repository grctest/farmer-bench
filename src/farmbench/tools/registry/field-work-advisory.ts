import { clockAtTick } from '../../engine/clock.ts';
import {
  leafWetnessHours,
  type PEST_PROFILES,
  pestAdvisoryPressure,
  pestCropValueCentsPerAcre,
  pestDailyGrowth,
  pestDegreeDayPressure,
  pestDegreeDayShare,
  pestDegreeDaysForDay,
  pestProfileDisclosure,
  pestTreatmentDecision,
  profileForCropState,
  sclerotiniaDiseasePressure,
} from '../../engine/pests.ts';
import {
  preDrainPlantAvailableWaterFraction,
  type SoilState,
  soilTestPpmToKgHa,
} from '../../engine/soil.ts';
import type { createSoilTestRecord } from '../../engine/soil-test.ts';
import {
  persistVariableRateToField,
  prescriptionRatesByZone,
} from '../../engine/soil-variable-rate.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  type FieldWeatherProfile,
  fieldWeather,
  fieldWeatherProfileForField,
  forecastWeatherWithConfidence,
  weatherForRunDay,
} from '../../engine/weather.ts';

// @lat: [[precision-agronomy#Precision agronomy#Pest pressure]]
/** Caps a zone's yield-potential index at 100 so downstream zone math stays coherent. */
function capZoneYieldPotential<
  T extends { readonly yieldPotentialPct?: number },
>(zones: readonly T[]): T[] {
  return zones.map((zone) =>
    zone.yieldPotentialPct === undefined
      ? zone
      : {
          ...zone,
          yieldPotentialPct: Math.max(0, Math.min(100, zone.yieldPotentialPct)),
        },
  );
}

/** Builds management zones and P/K prescriptions from grid soil samples. */
export function precisionGridPrescription(
  test: ReturnType<typeof createSoilTestRecord>,
  field: FarmState['fields'][number],
) {
  const bulkDensityKgM3 =
    (test.bulkDensityGcm3 ?? field.soil.bulkDensityGcm3) * 1_000;
  const samples = test.composites.map((composite, index) => ({
    id: `S${index + 1}`,
    phosphorusKgHa: soilTestPpmToKgHa(
      composite.analytes.phosphorusPpm,
      test.sampleDepthCm,
      bulkDensityKgM3,
    ),
    potassiumKgHa: soilTestPpmToKgHa(
      composite.analytes.potassiumPpm,
      test.sampleDepthCm,
      bulkDensityKgM3,
    ),
    ph: composite.analytes.ph,
    organicMatterPct: composite.analytes.organicMatterPct,
  }));
  const persisted = persistVariableRateToField(
    field,
    {
      samples,
      maxZones: 3,
      nutrients: ['phosphorus', 'potassium'],
      ...(field.soilClass === undefined ? {} : { soilClass: field.soilClass }),
    },
    'standard',
  );
  const phosphorus = persisted.variableRate['phosphorus'];
  const potassium = persisted.variableRate['potassium'];
  return {
    zones: capZoneYieldPotential(persisted.field.managementZones ?? []),
    prescriptions: persisted.field.prescriptions ?? [],
    variableRate: persisted.variableRate,
    ratesByZone: {
      phosphorus:
        phosphorus === undefined
          ? {}
          : prescriptionRatesByZone(phosphorus.prescription),
      potassium:
        potassium === undefined
          ? {}
          : prescriptionRatesByZone(potassium.prescription),
    },
  };
}

/** Chooses the most economically relevant pest profile for a crop.
 * Purpose: the scout card must name the profile settlement uses. Owner: this
 * advisory module delegates to `profileForCropState`; Sync: pass a persisted
 * profile id or stage so a settled disease is not shadowed by a weed. */
export function pestProfileForCrop(
  cropId: string,
  components: {
    readonly weeds: number;
    readonly insects: number;
    readonly disease: number;
  },
  options?: {
    readonly stage?: string;
    readonly persistedProfileId?: string;
    readonly degreeDays?: number;
    readonly leafWetnessHours?: number;
  },
) {
  return profileForCropState(cropId, components, {
    includeProvisional: true,
    ...options,
  });
}

/** Degree-day, leaf-wetness and treatment-economics block for scouting. */
export function pestEpidemiologyAdvice(input: {
  readonly profile: (typeof PEST_PROFILES)[string];
  readonly fieldId: string;
  readonly cropId: string;
  readonly stand: {
    readonly stage: string;
    readonly gddAccrued: number;
    readonly infectionPressure?: number | undefined;
    readonly leafWetnessHours?: number | undefined;
  };
  readonly weather: ReturnType<typeof fieldWeather>;
  readonly quality: number;
  readonly seed?: string;
  readonly state?: FarmState;
  readonly field?: FarmState['fields'][number];
  readonly forecastHorizonDays?: number;
  readonly catalog?: {
    crops: {
      crops: readonly {
        id: string;
        yield_ceiling: { quantity: number } | null;
        base_price: { amount_cents: number } | null;
      }[];
    };
  };
  /** A same-guild pass completed inside the re-treatment interval. */
  readonly recentControlActive?: boolean;
}) {
  const crop = input.catalog?.crops.crops.find(
    (candidate) => candidate.id === input.cropId,
  );
  const cropValueCentsPerAcre = pestCropValueCentsPerAcre(crop) ?? 0;
  const leafWetness = leafWetnessHours({
    precipMm: input.weather.precipMm,
    tMinC: input.weather.tMinC,
    tMaxC: input.weather.tMaxC,
    ...(input.weather.relativeHumidityPct === undefined
      ? {}
      : { humidityPct: input.weather.relativeHumidityPct }),
  });
  const degreeDays = pestDegreeDaysForDay(
    input.profile.baseTempC,
    input.profile.upperTempC,
    input.weather.tMinC,
    input.weather.tMaxC,
  );
  const observedPressure = Math.max(0, 1 - input.quality);
  // IPM-03: a persisted infection pressure is a disease quantity; insect and
  // weed profiles must decide from accumulated degree-days instead. The
  // Sclerotinia host profile publishes its wetness-shaped pressure so the
  // advisory decision matches what settlement will price.
  const persistedPressure =
    input.profile.kind !== 'disease'
      ? undefined
      : input.profile.id === 'dry_bean_sclerotinia'
        ? sclerotiniaDiseasePressure({
            infectionPressure: input.stand.infectionPressure ?? null,
            leafWetnessHours: input.stand.leafWetnessHours ?? null,
          })
        : input.stand.infectionPressure;
  const pressure = Math.max(
    0,
    Math.min(
      1,
      persistedPressure ??
        pestAdvisoryPressure({
          profile: input.profile,
          // IPM-03: pressure is a function of accumulated degree-days, not the
          // one-day thermal reading; the daily value stays as `todayDegreeDays`.
          degreeDays: Math.max(0, input.stand.gddAccrued),
          observedPressure,
          leafWetnessHours: leafWetness,
        }),
    ),
  );
  const stageSusceptible =
    input.profile.susceptibleStages === undefined ||
    input.profile.susceptibleStages.includes(input.stand.stage);
  const treatment = pestTreatmentDecision({
    profile: input.profile,
    pressure,
    cropValueCentsPerAcre,
    stageSusceptible,
    cropId: input.cropId,
    ...(input.recentControlActive === undefined
      ? {}
      : { recentControlActive: input.recentControlActive }),
  });
  const horizonDays = Math.max(1, Math.min(7, input.forecastHorizonDays ?? 1));
  let forecast:
    | {
        readonly day: number;
        readonly horizonDays: number;
        readonly pressure: number;
        readonly confidence: number;
      }
    | undefined;
  if (
    input.seed !== undefined &&
    input.seed.length > 0 &&
    input.state !== undefined &&
    input.state.clock.day + horizonDays <= 365
  ) {
    const targetDay = input.state.clock.day + horizonDays;
    const forecastWeather = forecastWeatherWithConfidence(
      input.seed,
      targetDay,
      horizonDays,
      input.state.clock.day,
      {
        fieldId: input.fieldId,
        climate: input.state.climate,
        yearIndex: input.state.clock.yearIndex,
        ...(input.field === undefined
          ? {}
          : {
              profile: (
                input.field as typeof input.field & {
                  readonly microclimate?: FieldWeatherProfile;
                }
              ).microclimate,
            }),
      },
    );
    const forecastWetness = leafWetnessHours({
      precipMm: forecastWeather.point.precipMm,
      tMinC: forecastWeather.point.tMinC,
      tMaxC: forecastWeather.point.tMaxC,
      ...(forecastWeather.point.relativeHumidityPct === undefined
        ? {}
        : { humidityPct: forecastWeather.point.relativeHumidityPct }),
    });
    const forecastDegreeDays = pestDegreeDaysForDay(
      input.profile.baseTempC,
      input.profile.upperTempC,
      forecastWeather.point.tMinC,
      forecastWeather.point.tMaxC,
    );
    const forecastPressure = pestDegreeDayPressure({
      profile: input.profile,
      // Accumulated plus next-day degree-days: a one-day reading alone is far
      // below the profile's season threshold and would always read as zero.
      degreeDays: Math.max(0, input.stand.gddAccrued) + forecastDegreeDays,
      rotationPressure: pressure,
      leafWetnessHours: forecastWetness,
    });
    forecast = {
      day: targetDay,
      horizonDays,
      pressure: Math.round(forecastPressure * 1000) / 1000,
      confidence:
        Math.round(
          Math.max(
            0,
            Math.min(
              1,
              1 -
                (forecastWeather.confidence.tMaxC.p90 -
                  forecastWeather.confidence.tMaxC.p10) /
                  20,
            ),
          ) * 1000,
        ) / 1000,
    };
  }
  return {
    profileId: input.profile.id,
    profileName: input.profile.name,
    kind: input.profile.kind,
    // Advisory daily epidemiology step: publishes the per-day growth term
    // beside the accumulated pressure readout; settlement never reads it.
    advisoryDailyGrowth:
      Math.round(
        pestDailyGrowth({
          profile: input.profile,
          tMinC: input.weather.tMinC,
          tMaxC: input.weather.tMaxC,
          precipMm: input.weather.precipMm,
          susceptibleStage: stageSusceptible,
          ...(input.weather.relativeHumidityPct === undefined
            ? {}
            : { humidityPct: input.weather.relativeHumidityPct }),
          rotationPressure: input.stand.infectionPressure ?? 0,
        }) * 10000,
      ) / 10000,
    // The attention window the profile is economically relevant in: publishing
    // it lets the agent see why a pressure read is or is not actionable today
    // instead of reading a stage-gated zero as a sudden pressure drop.
    susceptibleStages: input.profile.susceptibleStages ?? null,
    stageSusceptible,
    stageEligible: stageSusceptible,
    stageWindowOpen: stageSusceptible,
    ...(input.profile.provisional === true
      ? pestProfileDisclosure(input.profile)
      : {}),
    enablingTool:
      stageSusceptible && treatment.treat ? 'spray_field' : 'scout_field',
    nextAction: !stageSusceptible
      ? 'hold_outside_stage_window'
      : treatment.treat
        ? 'scout_to_confirm_then_spray'
        : 'monitor',
    accumulatedDegreeDays: Math.round(input.stand.gddAccrued),
    degreeDayThreshold: input.profile.degreeDayThreshold,
    degreeDayShare: pestDegreeDayShare(
      input.profile,
      Math.max(0, input.stand.gddAccrued),
    ),
    advisoryOnly: true,
    todayDegreeDays: Math.round(degreeDays * 10) / 10,
    leafWetnessHours: Math.round(leafWetness * 10) / 10,
    actionThreshold: input.profile.actionThreshold,
    economicThreshold: treatment.economicThreshold,
    pressureSource:
      persistedPressure === undefined ? 'degree_day' : 'persisted_infection',
    ...(forecast === undefined
      ? {
          forecastUnavailableReason:
            input.seed === undefined ||
            input.seed.length === 0 ||
            input.state === undefined
              ? 'forecast_inputs_unavailable'
              : 'horizon',
        }
      : { forecast }),
    treatment,
  };
}

/** Soil test sampling conditions. */
export function soilTestSamplingConditions(
  state: FarmState,
  fieldId: string,
  soil: SoilState,
  seed: string,
) {
  const currentAbsoluteDay = state.clock.yearIndex * 365 + state.clock.day - 1;
  const firstHistoryDay = Math.max(0, currentAbsoluteDay - 7);
  const samplingField = state.fields.find((field) => field.id === fieldId);
  const samplingProfile =
    samplingField === undefined
      ? undefined
      : fieldWeatherProfileForField(samplingField);
  let precipitationPastSevenDaysMm = 0;
  for (
    let absoluteDay = firstHistoryDay;
    absoluteDay < currentAbsoluteDay;
    absoluteDay += 1
  ) {
    const day = (absoluteDay % 365) + 1;
    precipitationPastSevenDaysMm += fieldWeather(
      weatherForRunDay({
        seed,
        climate: state.climate,
        yearIndex: Math.floor(absoluteDay / 365),
        day,
      }),
      seed,
      fieldId,
      day,
      samplingProfile,
    ).precipMm;
  }
  const currentWeather = fieldWeather(
    weatherForRunDay({
      seed,
      climate: state.climate,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    }),
    seed,
    fieldId,
    state.clock.day,
    samplingProfile,
  );
  const stateAvailableWaterFraction = preDrainPlantAvailableWaterFraction(
    soil,
    currentWeather.precipMm,
    0,
  );
  const scoutingHistory =
    state.extendedSystems?.infoNetwork?.scoutingHistory ?? [];
  const latestMoistureScout = scoutingHistory
    .filter((entry) => entry.fieldId === fieldId)
    .flatMap((entry) => entry.records)
    .filter((record) => record.focus === 'moisture')
    .sort(
      (left, right) =>
        left.observedAt.yearIndex * 365 +
        left.observedAt.day -
        (right.observedAt.yearIndex * 365 + right.observedAt.day),
    )
    .at(-1);
  const scoutAgeDays =
    latestMoistureScout === undefined
      ? undefined
      : currentAbsoluteDay -
        (latestMoistureScout.observedAt.yearIndex * 365 +
          latestMoistureScout.observedAt.day -
          1);
  const freshScout =
    latestMoistureScout !== undefined &&
    scoutAgeDays !== undefined &&
    scoutAgeDays >= 0 &&
    scoutAgeDays <= 3
      ? latestMoistureScout
      : undefined;
  const scoutedPrecip = freshScout?.observation.values['precipitationMm7d'];
  const scoutedAvailableWater =
    freshScout?.observation.values['soilWaterIndex'];
  const precipitationFromScout =
    typeof scoutedPrecip === 'number' && Number.isFinite(scoutedPrecip)
      ? Math.max(0, scoutedPrecip)
      : undefined;
  const availableWaterFromScout =
    typeof scoutedAvailableWater === 'number' &&
    Number.isFinite(scoutedAvailableWater)
      ? Math.max(0, Math.min(1, scoutedAvailableWater))
      : undefined;
  const daysSinceFertilizerApplication = state.workOrders
    .filter(
      (order) =>
        order.fieldId === fieldId &&
        order.operation === 'fertilize' &&
        order.status === 'complete' &&
        order.lastProgressTick !== null &&
        order.effectData?.kind === 'fertilize_soil',
    )
    .map((order) => {
      if (order.lastProgressTick === null) {
        throw new TypeError(
          `completed fertilizer work order ${order.id} has no application tick`,
        );
      }
      const appliedAt = clockAtTick(order.lastProgressTick);
      return (
        currentAbsoluteDay - (appliedAt.yearIndex * 365 + appliedAt.day - 1)
      );
    })
    .filter((days) => days >= 0)
    .sort((left, right) => left - right)[0];
  const daysSinceManureApplication = (
    state.extendedSystems?.compliance?.manureApplicationRecords ?? []
  )
    .filter((application) => application.fieldId === fieldId)
    .map((application) => {
      const appliedAt = application.appliedAt;
      return (
        currentAbsoluteDay - (appliedAt.yearIndex * 365 + appliedAt.day - 1)
      );
    })
    .filter((days) => days >= 0)
    .sort((left, right) => left - right)[0];
  return {
    daysSinceFertilizerApplication: daysSinceFertilizerApplication ?? null,
    daysSinceManureApplication: daysSinceManureApplication ?? null,
    waterContentFraction: soil.waterMm / 1_000,
    saturationFraction: soil.saturation,
    availableWaterFraction:
      availableWaterFromScout ?? stateAvailableWaterFraction,
    precipitationPastSevenDaysMm:
      precipitationFromScout ?? precipitationPastSevenDaysMm,
    precipitationHistoryDays:
      precipitationFromScout === undefined
        ? currentAbsoluteDay - firstHistoryDay
        : 7,
  };
}
