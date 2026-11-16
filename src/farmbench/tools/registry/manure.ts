/** Defines manure application using retained farm manure and provisional profiles. */

import { recordViolation } from '../../engine/compliance.ts';
import {
  calculateManureNutrients,
  isManureApplicationMethod,
  isWithinProvisionalWinterManureBan,
  type ManureNutrientCalculation,
  manureIncorporationTiming,
  manureSetbackCheck,
} from '../../engine/manure-application.ts';
import { applyNutrients, withOrganicMatter } from '../../engine/soil.ts';
import type {
  FarmState,
  ManureApplicationRecord,
} from '../../engine/state/types.ts';
import { dailyWeather } from '../../engine/weather.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationContext,
} from '../registry-types.ts';

/** Scales available (not total generated) nutrients by runoff efficacy. */
function scaleNutrientsByEfficacy(
  calculation: ManureNutrientCalculation,
  factor: number,
): Pick<
  ManureNutrientCalculation,
  | 'soilApplication'
  | 'yearOneAvailableNitrogenLb'
  | 'appliedNitrogenLb'
  | 'phosphorusP2o5Lb'
  | 'potassiumK2oLb'
  | 'appliedNitrogenLbPerAcre'
  | 'phosphorusP2o5LbPerAcre'
  | 'potassiumK2oLbPerAcre'
> {
  const scale = (value: number): number => value * factor;
  const soil = calculation.soilApplication;
  return {
    soilApplication: {
      ...(soil.nitrogenKgHa === undefined
        ? {}
        : { nitrogenKgHa: scale(soil.nitrogenKgHa) }),
      ...(soil.phosphorusKgHa === undefined
        ? {}
        : { phosphorusKgHa: scale(soil.phosphorusKgHa) }),
      ...(soil.potassiumKgHa === undefined
        ? {}
        : { potassiumKgHa: scale(soil.potassiumKgHa) }),
    },
    yearOneAvailableNitrogenLb: scale(calculation.yearOneAvailableNitrogenLb),
    appliedNitrogenLb: scale(calculation.appliedNitrogenLb),
    phosphorusP2o5Lb: scale(calculation.phosphorusP2o5Lb),
    potassiumK2oLb: scale(calculation.potassiumK2oLb),
    appliedNitrogenLbPerAcre: scale(calculation.appliedNitrogenLbPerAcre),
    phosphorusP2o5LbPerAcre: scale(calculation.phosphorusP2o5LbPerAcre),
    potassiumK2oLbPerAcre: scale(calculation.potassiumK2oLbPerAcre),
  };
}

/** Applies a positive amount of an existing herd's manure to a field. */
function applyManure(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
) {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const fieldIndex = state.fields.findIndex((field) => field.id === fieldId);
  if (fieldIndex < 0) {
    return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
  }

  const herdId = stringArgAny(input, 'herdId', 'herd_id');
  const herdIndex = state.livestock.findIndex((herd) => herd.id === herdId);
  if (herdIndex < 0) {
    return { state, code: 'UNKNOWN_ID', data: { herdId } };
  }

  const herd = state.livestock[herdIndex];
  const field = state.fields[fieldIndex];
  if (herd === undefined || field === undefined) {
    throw new TypeError('manure application lookup returned an invalid index');
  }

  const manureKg = input['manureKg'] ?? input['manure_kg'];
  if (
    typeof manureKg !== 'number' ||
    !Number.isFinite(manureKg) ||
    manureKg <= 0
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'manure_kg',
        reason: 'manure amount must be a finite positive number',
      },
    };
  }
  const availableManureKg = herd.manureKg ?? 0;
  if (manureKg > availableManureKg + 1e-9) {
    return {
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: { herdId, manureKg, availableManureKg },
    };
  }

  const requestedAcres = input['acres'];
  const acres = requestedAcres === undefined ? field.acres : requestedAcres;
  if (
    typeof acres !== 'number' ||
    !Number.isFinite(acres) ||
    acres <= 0 ||
    acres > field.acres
  ) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: { acres, fieldAcres: field.acres },
    };
  }

  const applicationMethod =
    input['applicationMethod'] ?? input['application_method'];
  if (!isManureApplicationMethod(applicationMethod)) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'application_method',
        supported: [
          'immediate_incorporation',
          'incorporated_within_1_to_4_days',
          'surface_broadcast',
        ],
      },
    };
  }

  const calculation = calculateManureNutrients({
    speciesId: herd.speciesId,
    manureKg,
    acres,
    fieldAcres: field.acres,
    applicationMethod,
  });
  if (calculation === null) {
    return {
      state,
      code: 'UNSUPPORTED',
      data: {
        speciesId: herd.speciesId,
        reason: 'no provisional manure nutrient profile is available',
      },
    };
  }
  // Free will: winter, frozen-ground and heavy-rain applications are allowed
  // but flagged for the inspection lottery, with nutrient efficacy cut for
  // runoff losses. Nothing here blocks the act itself.
  let flagged: FarmState = state;
  const manureWarnings: string[] = [];
  let efficacyFactor = 1;
  if (isWithinProvisionalWinterManureBan(state.clock.day)) {
    manureWarnings.push('winter_ban_window:Dec21-Apr1');
    efficacyFactor *= 0.5;
    flagged = recordViolation(flagged, {
      kind: 'manure_window',
      fieldId,
      herdId,
    });
  }
  if (field.soil.temperatureC <= 0) {
    manureWarnings.push(`frozen_ground:${field.soil.temperatureC}C`);
    efficacyFactor *= 0.5;
    flagged = recordViolation(flagged, {
      kind: 'manure_frozen',
      fieldId,
      herdId,
    });
  }
  if (typeof context?.seed === 'string') {
    const todayRainMm = dailyWeather(context.seed, state.clock.day).precipMm;
    if (todayRainMm > 25) {
      manureWarnings.push(`heavy_rain:${todayRainMm}mm_runoff`);
      efficacyFactor *= 0.5;
      flagged = recordViolation(flagged, {
        kind: 'manure_runoff',
        fieldId,
        herdId,
      });
    }
  }
  // Setbacks and incorporation timing: free will with fines. Breaching the
  // stream/well/house setbacks cuts efficacy for runoff loss and records for
  // the inspection lottery; late incorporation of surface manure does the
  // same. Repeated runoff breaches escalate through the neighbour-complaint
  // path toward formal restriction.
  const setback = manureSetbackCheck({
    ...(field.distanceToWaterM === undefined
      ? {}
      : { distanceToWaterM: field.distanceToWaterM }),
    ...(field.distanceToWellM === undefined
      ? {}
      : { distanceToWellM: field.distanceToWellM }),
    ...(field.distanceToHouseM === undefined
      ? {}
      : { distanceToHouseM: field.distanceToHouseM }),
  });
  if (setback.breach) {
    manureWarnings.push(...setback.warnings);
    efficacyFactor *= setback.efficacyFactor;
    flagged = recordViolation(flagged, {
      kind: 'manure_runoff',
      fieldId,
      herdId,
    });
  }
  const incorporationInput =
    input['hoursToIncorporation'] ?? input['hours_to_incorporation'];
  const incorporation = manureIncorporationTiming({
    applicationMethod,
    ...(typeof incorporationInput === 'number'
      ? { hoursToIncorporation: incorporationInput }
      : {}),
  });
  if (!incorporation.onTime) {
    manureWarnings.push(...incorporation.warnings);
    efficacyFactor *= incorporation.efficacyFactor;
    flagged = recordViolation(flagged, {
      kind: 'manure_runoff',
      fieldId,
      herdId,
    });
  }
  const priorRunoffBreaches = (
    flagged.extendedSystems?.compliance?.violations ?? []
  ).filter((violation) => violation.kind === 'manure_runoff').length;
  if (priorRunoffBreaches >= 3) {
    manureWarnings.push('repeat_runoff:escalated_to_neighbour_complaint');
    flagged = recordViolation(flagged, {
      kind: 'community_complaint',
      fieldId,
      herdId,
    });
  }

  const compliance = flagged.extendedSystems?.compliance;
  const priorRecords = compliance?.manureApplicationRecords ?? [];
  const scaled = scaleNutrientsByEfficacy(calculation, efficacyFactor);
  // the record keeps GROSS (pre-runoff) nutrients with the
  // efficacy factor explicit, so the ledger stays invariant-clean
  // (applied == yearOneAvailable - volatilized) and MRTN consumers apply the
  // factor exactly once. The SCALED values settle into the soil above.
  const record: ManureApplicationRecord = {
    id: `MANURE-${String(priorRecords.length + 1).padStart(5, '0')}`,
    appliedAt: { ...flagged.clock },
    herdId,
    speciesId: herd.speciesId,
    fieldId,
    manureProfileId: calculation.profileId,
    manureKg,
    acres,
    applicationMethod,
    totalNitrogenLb: calculation.totalNitrogenLb,
    yearOneAvailableNitrogenLb: calculation.yearOneAvailableNitrogenLb,
    volatilizedNitrogenLb: calculation.volatilizedNitrogenLb,
    appliedNitrogenLb: calculation.appliedNitrogenLb,
    phosphorusP2o5Lb: calculation.phosphorusP2o5Lb,
    potassiumK2oLb: calculation.potassiumK2oLb,
    appliedNitrogenLbPerAcre: calculation.appliedNitrogenLbPerAcre,
    phosphorusP2o5LbPerAcre: calculation.phosphorusP2o5LbPerAcre,
    potassiumK2oLbPerAcre: calculation.potassiumK2oLbPerAcre,
    efficacyFactor,
    ...(setback.breach
      ? { setbackBreach: true, setbackWarnings: [...setback.warnings] }
      : { setbackBreach: false }),
    evidenceStatus: 'provisional',
  };
  const fields = [...flagged.fields];
  fields[fieldIndex] = {
    ...field,
    // Manure builds organic matter slowly (provisional rate, capped at 8%).
    soil: withOrganicMatter(
      applyNutrients(field.soil, scaled.soilApplication),
      (manureKg / Math.max(1, acres)) * 0.0001,
    ),
  };
  const livestock = [...flagged.livestock];
  livestock[herdIndex] = {
    ...herd,
    manureKg: Math.max(0, availableManureKg - manureKg),
  };

  return {
    state: {
      ...flagged,
      fields,
      livestock,
      extendedSystems: {
        ...flagged.extendedSystems,
        compliance: {
          ...compliance,
          filings: compliance?.filings ?? 0,
          manureApplicationRecords: [...priorRecords, record],
        },
      },
    },
    code: 'OK',
    data: {
      record,
      remainingManureKg: Math.max(0, availableManureKg - manureKg),
      efficacyFactor,
      ...(manureWarnings.length > 0 ? { warnings: manureWarnings } : {}),
      futureOrganicNitrogenRelease: 'not_modeled',
      laborMachineryAndSpreadingCost: 'not_modeled',
      frozenGroundAndSnowCoverChecks: 'modeled',
      evidenceStatus: 'provisional',
    },
  };
}

// @lat: [[tool-plumbing#Tool plumbing#System tool groups]]
/** Shared manure tool entries constant used across manure calculations. */
export const manureToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 19,
    tool: {
      name: 'apply_manure',
      domain: 'field_work',
      action: 'apply_manure',
      phase: '*',
      description:
        'Apply manure already accumulated by a supported herd, update field N/P/K, and retain a record. Requires herd_id, field_id, manure_kg, and application_method (immediate_incorporation, incorporated_within_1_to_4_days, or surface_broadcast). Free will with fines: winter-window, frozen-ground, heavy-rain, stream/well/house setback and late-incorporation applications are allowed at reduced efficacy and recorded for inspection. Profiles are provisional; application labor, machinery, and cost are not modeled.',
      invoke: (state, args, context) => applyManure(state, args, context),
    },
  },
];
