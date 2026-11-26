/** Defines manure application using retained farm manure and provisional profiles. */

import { recordViolation } from '../../engine/compliance.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { lienSaleGuard } from '../../engine/lender.ts';
import {
  calculateManureNutrients,
  isManureApplicationMethod,
  isWithinProvisionalWinterManureBan,
  MANURE_PROFILES,
  type ManureNutrientCalculation,
  type ManureWaterClass,
  manureIncorporationTiming,
  manureSetbackCheck,
  manureWinterSpreadAssessment,
  validateManureApplicationRecordUnits,
  validateManureProfile,
} from '../../engine/manure-application.ts';
import { manureManagementStatus } from '../../engine/manure-management.ts';
import { drawManureFromStorage } from '../../engine/manure-storage.ts';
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

function sellBulkLot(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
) {
  const input = asRecord(args);
  const lotId = stringArgAny(
    input,
    'inventoryLotId',
    'lotId',
    'inventory_lot_id',
  );
  const index = state.inventory.findIndex((lot) => lot.id === lotId);
  const lot = state.inventory[index];
  if (lot === undefined || lot.unit !== 'kg') {
    return { state, code: 'UNKNOWN_ID', data: { inventoryLotId: lotId } };
  }
  const lien = lienSaleGuard(state.programsState?.applications ?? [], lot.id);
  if (!lien.allowed) {
    return {
      state,
      code: 'SALE_REQUIRES_LIEN_RELEASE',
      data: {
        inventoryLotId: lotId,
        reason: lien.reason,
        enablingTool: 'release_lien',
      },
    };
  }
  const product = context?.catalog?.products.products.find(
    (candidate) => candidate.id === lot.productId,
  );
  if (
    product === undefined ||
    (product.category !== 'feed' && product.base_price.unit !== 'kg')
  ) {
    return {
      state,
      code: 'UNKNOWN_PRODUCT',
      data: { productId: lot.productId },
    };
  }
  const quantityKg = input['qty'] ?? input['quantityKg'] ?? input['quantity'];
  if (
    typeof quantityKg !== 'number' ||
    !Number.isSafeInteger(quantityKg) ||
    quantityKg <= 0 ||
    quantityKg > lot.quantity ||
    product.base_price.unit !== 'kg'
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { inventoryLotId: lotId, quantityKg, availableKg: lot.quantity },
    };
  }
  const revenueCents = Math.round(product.base_price.amount_cents * quantityKg);
  if (!Number.isSafeInteger(revenueCents) || revenueCents <= 0) {
    return { state, code: 'VALIDATION_ERROR', data: { revenueCents } };
  }
  const valueRemoved =
    quantityKg === lot.quantity
      ? lot.valueCents
      : Math.round((lot.valueCents * quantityKg) / lot.quantity);
  const inventory = [...state.inventory];
  inventory[index] = {
    ...lot,
    quantity: lot.quantity - quantityKg,
    valueCents: lot.valueCents - valueRemoved,
  };
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Bulk lot sale: ${lot.productId}`,
    [
      { accountId: 'cash', direction: 'debit', amountCents: revenueCents },
      {
        accountId: 'other_income',
        direction: 'credit',
        amountCents: revenueCents,
      },
    ],
  );
  return {
    state: {
      ...state,
      inventory,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    code: 'OK',
    data: {
      inventoryLotId: lotId,
      productId: lot.productId,
      quantityKg,
      revenueCents,
    },
  };
}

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

  const hasArg = (...keys: string[]): boolean =>
    keys.some((key) => input[key] !== undefined);
  const numericArg = (...keys: string[]): number | undefined => {
    for (const key of keys) {
      const value = input[key];
      if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
        return value;
      }
    }
    return undefined;
  };
  const booleanArg = (...keys: string[]): boolean | undefined => {
    for (const key of keys) {
      const value = input[key];
      if (typeof value === 'boolean') return value;
    }
    return undefined;
  };
  const snowCoverCm = numericArg('snowCoverCm', 'snow_cover_cm');
  if (hasArg('snowCoverCm', 'snow_cover_cm') && snowCoverCm === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'snow_cover_cm',
        reason: 'snow cover must be a finite non-negative number',
      },
    };
  }
  // Animal units are state-derived from the herd and catalog; a caller value
  // can never choose the winter-ban branch. An echoed ignoredArgs keeps the
  // substitution visible to the agent instead of silently changing the rule.
  const animalUnitCapacity = Math.max(
    0,
    context?.catalog?.animals === undefined
      ? 0
      : (manureManagementStatus(state, context.catalog.animals)
          .animalUnitCapacity ?? 0),
  );
  const ignoredCapacityArgs = hasArg(
    'animalUnitCapacity',
    'animal_unit_capacity',
  )
    ? { ignoredArgs: ['animalUnitCapacity'] }
    : {};
  const permanentVegetatedBufferFt = numericArg(
    'permanentVegetatedBufferFt',
    'permanent_vegetated_buffer_ft',
  );
  if (
    hasArg('permanentVegetatedBufferFt', 'permanent_vegetated_buffer_ft') &&
    permanentVegetatedBufferFt === undefined
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'permanent_vegetated_buffer_ft',
        reason: 'vegetated buffer must be a finite non-negative number',
      },
    };
  }
  const requestedWaterClass: unknown =
    input['waterClass'] ?? input['water_class'];
  if (
    requestedWaterClass !== undefined &&
    requestedWaterClass !== 'ordinary' &&
    requestedWaterClass !== 'high_quality' &&
    requestedWaterClass !== 'outstanding_iowa_water'
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'water_class',
        reason:
          'water class must be ordinary, high_quality or outstanding_iowa_water',
      },
    };
  }
  const waterClass =
    requestedWaterClass === undefined
      ? undefined
      : (requestedWaterClass as ManureWaterClass);
  for (const [field, keyA, keyB] of [
    ['ground_frozen', 'groundFrozen', 'ground_frozen'],
    [
      'incorporated_within_24h_same_date',
      'incorporatedWithin24hSameDate',
      'incorporated_within_24h_same_date',
    ],
    [
      'emergency_dnr_variance',
      'emergencyDnrVariance',
      'emergency_dnr_variance',
    ],
  ] as const) {
    const raw = input[keyA] ?? input[keyB];
    if (raw !== undefined && typeof raw !== 'boolean') {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { field, reason: 'expected a boolean' },
      };
    }
  }
  const incorporationInput =
    input['hoursToIncorporation'] ?? input['hours_to_incorporation'];
  const hoursToIncorporation =
    typeof incorporationInput === 'number' ? incorporationInput : undefined;
  const calculation = calculateManureNutrients({
    speciesId: herd.speciesId,
    manureKg,
    acres,
    fieldAcres: field.acres,
    applicationMethod,
    ...(hoursToIncorporation === undefined ? {} : { hoursToIncorporation }),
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
  const profileValidation = validateManureProfile(calculation.profileId);
  if (!profileValidation.valid) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'manure_profile',
        reason: 'manure profile fails calibrated unit and band validation',
        issues: profileValidation.issues,
      },
    };
  }
  // Free will: winter, frozen-ground and heavy-rain applications are allowed
  // but flagged for the inspection lottery, with nutrient efficacy cut for
  // runoff losses. Nothing here blocks the act itself.
  let flagged: FarmState = state;
  const manureWarnings: string[] = [];
  let efficacyFactor = 1;
  const winterWeather = dailyWeather(
    context?.seed ?? 'farmbench',
    state.clock.day,
  );
  const useCalibratedWinter =
    MANURE_PROFILES[calculation.profileId]?.nutrientBasis ===
      'thousand_gallons' && animalUnitCapacity >= 500;
  let winterAssessment: ReturnType<typeof manureWinterSpreadAssessment> | null =
    null;
  if (useCalibratedWinter) {
    const snowCoverCm =
      winterWeather.precipMm > 0 && winterWeather.tMinC <= 0 ? 5 : 0;
    const groundFrozen =
      winterWeather.tMinC <= 0 || field.soil.temperatureC <= 0;
    const emergencyDnrVariance = booleanArg(
      'emergencyDnrVariance',
      'emergency_dnr_variance',
    );
    winterAssessment = manureWinterSpreadAssessment({
      cropYearDay: state.clock.day,
      nutrientBasis: MANURE_PROFILES[calculation.profileId].nutrientBasis,
      animalUnitCapacity,
      ...(snowCoverCm === undefined ? {} : { snowCoverCm }),
      ...(groundFrozen === undefined ? {} : { groundFrozen }),
      ...(emergencyDnrVariance === undefined ? {} : { emergencyDnrVariance }),
    });
    if (winterAssessment.prohibited) {
      manureWarnings.push(`winter_rule:${winterAssessment.reasons.join('+')}`);
      efficacyFactor *= 0.5;
      flagged = recordViolation(flagged, {
        kind: 'manure_window',
        fieldId,
        herdId,
      });
    }
  } else if (isWithinProvisionalWinterManureBan(state.clock.day)) {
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
  const incorporatedWithin24hSameDate = booleanArg(
    'incorporatedWithin24hSameDate',
    'incorporated_within_24h_same_date',
  );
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
    ...(waterClass === undefined ? {} : { waterClass }),
    ...(incorporatedWithin24hSameDate === undefined
      ? {}
      : { incorporatedWithin24hSameDate }),
    ...(permanentVegetatedBufferFt === undefined
      ? {}
      : { permanentVegetatedBufferFt }),
  });
  const setbackDistancesUnknown =
    field.distanceToWaterM === undefined ||
    field.distanceToWellM === undefined ||
    field.distanceToHouseM === undefined;
  if (setbackDistancesUnknown) {
    manureWarnings.push('setback_unknown:state_distances_required');
    efficacyFactor *= 0.5;
    flagged = recordViolation(flagged, {
      kind: 'manure_runoff',
      fieldId,
      herdId,
    });
  }
  if (setback.breach) {
    manureWarnings.push(...setback.warnings);
    efficacyFactor *= setback.efficacyFactor;
    flagged = recordViolation(flagged, {
      kind: 'manure_runoff',
      fieldId,
      herdId,
    });
  }
  const incorporation = manureIncorporationTiming({
    applicationMethod,
    ...(hoursToIncorporation === undefined ? {} : { hoursToIncorporation }),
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
  const recordIssues = validateManureApplicationRecordUnits({
    manureProfileId: record.manureProfileId,
    totalNitrogenLb: record.totalNitrogenLb,
    yearOneAvailableNitrogenLb: record.yearOneAvailableNitrogenLb,
    volatilizedNitrogenLb: record.volatilizedNitrogenLb,
    appliedNitrogenLb: record.appliedNitrogenLb,
    acres: record.acres,
    appliedNitrogenLbPerAcre: record.appliedNitrogenLbPerAcre,
    phosphorusP2o5Lb: record.phosphorusP2o5Lb,
    phosphorusP2o5LbPerAcre: record.phosphorusP2o5LbPerAcre,
    potassiumK2oLb: record.potassiumK2oLb,
    potassiumK2oLbPerAcre: record.potassiumK2oLbPerAcre,
    ...(record.efficacyFactor === undefined
      ? {}
      : { efficacyFactor: record.efficacyFactor }),
  });
  if (recordIssues.length > 0) {
    throw new TypeError(
      `manure application record failed unit validation: ${recordIssues.join(', ')}`,
    );
  }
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

  // Applying from a herd also draws down the storage view of the same pool,
  // so a later `manage_manure action:sell` cannot sell the same kilograms.
  const drawn = drawManureFromStorage(flagged, manureKg);
  return {
    state: {
      ...drawn,
      fields,
      livestock,
      extendedSystems: {
        ...drawn.extendedSystems,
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
      ...(winterAssessment === null
        ? {}
        : { winterRuleAssessment: winterAssessment }),
      evidenceStatus: 'provisional',
      ...ignoredCapacityArgs,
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
        'Apply manure already accumulated by a supported herd, update field N/P/K, and retain a record. Requires herd_id, field_id, manure_kg, and application_method (immediate_incorporation, incorporated_within_1_to_4_days, or surface_broadcast). Optional calibrated inputs: hours_to_incorporation (volatilization band), water_class/incorporated_within_24h_same_date/permanent_vegetated_buffer_ft (200/50/800 ft setbacks), and snow_cover_cm/ground_frozen/emergency_dnr_variance (split winter rule for liquid CFO manure above 500 animal units derived from herd and catalog; any supplied animal_unit_capacity is ignored). Free will with fines: unsafe applications are allowed at reduced efficacy and recorded for inspection. Profiles are provisional; application labor, machinery, and cost are not modeled.',
      invoke: (state, args, context) => applyManure(state, args, context),
    },
  },
  {
    order: 19.2,
    tool: {
      name: 'sell_bulk_lot',
      domain: 'markets',
      action: 'sell_bulk_lot',
      phase: 'M/A/E',
      description:
        'Sell a bulk kg lot of home-grown feed or manure at its catalog price. Requires inventoryLotId and qty; caller price overrides are ignored and the lot value is removed pro rata.',
      invoke: (state, args, context) => sellBulkLot(state, args, context),
    },
  },
];
