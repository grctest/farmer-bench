import { compareCodeUnits } from '../../core/canonical.ts';
import { clockAtTick } from '../../engine/clock.ts';
import {
  leafWetnessHours,
  PEST_PROFILES,
  pestDegreeDaysForDay,
  pestTreatmentDecision,
} from '../../engine/pests.ts';
import { type SoilState, soilTestPpmToKgHa } from '../../engine/soil.ts';
import type { createSoilTestRecord } from '../../engine/soil-test.ts';
import {
  persistVariableRateToField,
  prescriptionRatesByZone,
} from '../../engine/soil-variable-rate.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { fieldWeather, weatherForRunDay } from '../../engine/weather.ts';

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

/** Chooses the most economically relevant pest profile for a crop. */
export function pestProfileForCrop(
  cropId: string,
  components: {
    readonly weeds: number;
    readonly insects: number;
    readonly disease: number;
  },
) {
  const candidates = Object.values(PEST_PROFILES).filter(
    (profile) => profile.cropIds?.includes(cropId) ?? false,
  );
  if (candidates.length === 0) return undefined;
  const pressureFor = (kind: string): number =>
    kind === 'disease'
      ? components.disease
      : kind === 'insect'
        ? components.insects
        : components.weeds;
  return [...candidates].sort(
    (left, right) =>
      pressureFor(right.kind) - pressureFor(left.kind) ||
      compareCodeUnits(left.id, right.id),
  )[0];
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
  };
  readonly weather: ReturnType<typeof fieldWeather>;
  readonly quality: number;
  readonly catalog?: {
    crops: {
      crops: readonly {
        id: string;
        yield_ceiling: { quantity: number } | null;
        base_price: { amount_cents: number } | null;
      }[];
    };
  };
}) {
  const crop = input.catalog?.crops.crops.find(
    (candidate) => candidate.id === input.cropId,
  );
  const cropValueCentsPerAcre =
    crop === undefined ||
    crop.yield_ceiling === null ||
    crop.base_price === null
      ? 0
      : crop.yield_ceiling.quantity * crop.base_price.amount_cents;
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
  // Persisted weather-driven infection pressure supersedes the old 1-quality
  // proxy when the night tick has written it for this stand.
  const pressure = Math.max(
    0,
    Math.min(
      1,
      input.stand.infectionPressure ?? Math.max(0, 1 - input.quality),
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
  });
  return {
    profileId: input.profile.id,
    profileName: input.profile.name,
    kind: input.profile.kind,
    accumulatedDegreeDays: Math.round(input.stand.gddAccrued),
    todayDegreeDays: Math.round(degreeDays * 10) / 10,
    leafWetnessHours: Math.round(leafWetness * 10) / 10,
    actionThreshold: input.profile.actionThreshold,
    economicThreshold: treatment.economicThreshold,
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
    ).precipMm;
  }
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
    precipitationPastSevenDaysMm,
    precipitationHistoryDays: currentAbsoluteDay - firstHistoryDay,
  };
}
