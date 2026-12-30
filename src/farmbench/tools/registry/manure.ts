/** Defines manure application using retained farm manure and provisional profiles. */

import { evidenceStatusFor } from '../../catalog/evidence-status.ts';
import { recordViolation } from '../../engine/compliance.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { lienSaleGuard } from '../../engine/lender.ts';
import {
  calculateManureNutrients,
  isManureApplicationMethod,
  issueManureVariance,
  isWithinProvisionalWinterManureBan,
  MANURE_PROFILES,
  MANURE_SETBACK_FT,
  MANURE_SETBACK_M,
  MANURE_WINTER_RULES,
  type ManureNutrientCalculation,
  manureIncorporationTiming,
  manureSetbackCheck,
  manureSetbackMetres,
  manureSnowCoverCm,
  manureVarianceActive,
  manureWinterSpreadAssessment,
  validateManureApplicationRecordUnits,
  validateManureProfile,
} from '../../engine/manure-application.ts';
import { manureManagementStatus } from '../../engine/manure-management.ts';
import type { DrawnApplicationRecord } from '../../engine/manure-storage.ts';
import {
  drawManureFromStorage,
  MANURE_PROVISIONAL_FREEBOARD_PCT,
  removeManureFromPool,
} from '../../engine/manure-storage.ts';
import { applyNutrients, withOrganicMatter } from '../../engine/soil.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  activatePollutionRider,
  manureStorageSafe,
  pollutionRiderFor,
  pollutionRiderPremiumCents,
} from '../../engine/waste-system.ts';
import {
  fieldWeatherProfileForField,
  weatherForField,
} from '../../engine/weather.ts';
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
  const lot = state.inventory[index] as
    | ((typeof state.inventory)[number] & { readonly saleSettled?: boolean })
    | undefined;
  if (lot === undefined || lot.unit !== 'kg') {
    return { state, code: 'UNKNOWN_ID', data: { inventoryLotId: lotId } };
  }
  // `manage_manure action:sell` already credited cash when it minted this lot.
  // Retire the paid lot without a second credit; a repeat then reports the
  // registered settled code instead of minting income from the same manure.
  if (lot.saleSettled === true) {
    if (lot.quantity <= 0) {
      return {
        state,
        code: 'ALREADY_SETTLED',
        data: { inventoryLotId: lotId, reason: 'haul sale already settled' },
      };
    }
    const settledInventory = [...state.inventory];
    settledInventory[index] = { ...lot, quantity: 0, valueCents: 0 };
    return {
      state: { ...state, inventory: settledInventory },
      code: 'OK',
      data: {
        inventoryLotId: lotId,
        productId: lot.productId,
        revenueCents: 0,
        saleSettled: true,
      },
    };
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
  // Animal units are state-derived from the herd and catalog; a caller value can
  // never choose the winter-ban branch, and an echoed ignoredArgs keeps it visible.
  // The same status read answers the plan-required question; the threshold is never recomputed.
  const mmpStatus =
    context?.catalog?.animals === undefined
      ? undefined
      : manureManagementStatus(state, context.catalog.animals);
  const animalUnitCapacity = Math.max(0, mmpStatus?.animalUnitCapacity ?? 0);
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
  const waterClass = field.waterClass;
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
    input['hoursToIncorporation'] !== undefined
      ? input['hoursToIncorporation']
      : input['hours_to_incorporation'];
  if (
    incorporationInput !== undefined &&
    (typeof incorporationInput !== 'number' ||
      !Number.isFinite(incorporationInput) ||
      incorporationInput < 0)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'hours_to_incorporation',
        reason: 'hours to incorporation must be finite and non-negative',
      },
    };
  }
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
  const ignoredArgs: string[] = [
    ...((ignoredCapacityArgs as { ignoredArgs?: readonly string[] })
      .ignoredArgs ?? []),
  ];
  // Snow cover and ground state are recomputed from weather and soil below;
  // a supplied value never chooses the winter branch, so echo it as ignored.
  if (hasArg('snowCoverCm', 'snow_cover_cm')) ignoredArgs.push('snowCoverCm');
  if (hasArg('groundFrozen', 'ground_frozen')) ignoredArgs.push('groundFrozen');
  let efficacyFactor = 1;
  // Field-local, climate- and year-aware weather is the one authority here, so
  // the winter and heavy-rain gates match `applyFinishedCompost`.
  const weatherSeed =
    context?.seed ?? state.runConfig?.weatherSeed ?? 'farmbench';
  const winterWeather = weatherForField({
    seed: weatherSeed,
    ...(state.climate === undefined ? {} : { climate: state.climate }),
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    fieldId: field.id,
    profile: fieldWeatherProfileForField(field),
  });
  const useCalibratedWinter =
    MANURE_PROFILES[calculation.profileId]?.nutrientBasis ===
      'thousand_gallons' && animalUnitCapacity >= 500;
  let winterAssessment: ReturnType<typeof manureWinterSpreadAssessment> | null =
    null;
  if (useCalibratedWinter) {
    const weatherSnowCoverCm = manureSnowCoverCm(winterWeather);
    const groundFrozen =
      winterWeather.tMinC <= 0 || field.soil.temperatureC <= 0;
    // The exemption is issued by the regulator into state; a caller boolean
    // is echoed as ignored so it cannot lift the efficacy cut by itself.
    if (
      booleanArg('emergencyDnrVariance', 'emergency_dnr_variance') !== undefined
    ) {
      ignoredArgs.push('emergencyDnrVariance');
    }
    const emergencyDnrVariance = manureVarianceActive(
      state,
      state.clock.yearIndex,
    );
    winterAssessment = manureWinterSpreadAssessment({
      cropYearDay: state.clock.day,
      nutrientBasis: MANURE_PROFILES[calculation.profileId].nutrientBasis,
      animalUnitCapacity,
      ...(weatherSnowCoverCm === undefined
        ? {}
        : { snowCoverCm: weatherSnowCoverCm }),
      ...(groundFrozen === undefined ? {} : { groundFrozen }),
      ...(emergencyDnrVariance ? { emergencyDnrVariance: true } : {}),
    });
  }
  // One winter verdict: the calibrated rule when it applies, otherwise the
  // provisional calendar ban. This keeps the boundary (exactly 500 AU, where
  // the calibrated assessment is not applicable) from skipping both rules.
  const winterProhibited =
    winterAssessment?.applicable === true
      ? winterAssessment.prohibited
      : isWithinProvisionalWinterManureBan(state.clock.day);
  if (winterProhibited) {
    manureWarnings.push(
      winterAssessment?.applicable === true
        ? `winter_rule:${winterAssessment.reasons.join('+')}`
        : 'winter_ban_window:Dec21-Apr1',
    );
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
    const todayRainMm = winterWeather.precipMm;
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
  // stream/well/house setbacks cuts efficacy for runoff loss and records for the
  // inspection lottery; late incorporation does the same, and repeated runoff breaches escalate via neighbour complaint toward formal restriction.
  for (const [argKey, keyA, keyB, stamped] of [
    ['waterClass', 'waterClass', 'water_class', waterClass !== undefined],
    [
      'incorporatedWithin24hSameDate',
      'incorporatedWithin24hSameDate',
      'incorporated_within_24h_same_date',
      false,
    ],
    [
      'permanentVegetatedBufferFt',
      'permanentVegetatedBufferFt',
      'permanent_vegetated_buffer_ft',
      field.permanentVegetatedBufferFt !== undefined,
    ],
  ] as const) {
    if (hasArg(keyA, keyB) && !stamped) ignoredArgs.push(argKey);
  }
  const incorporatedWithin24hSameDate = field.incorporatedWithin24hSameDate;
  const fieldBufferFt = field.permanentVegetatedBufferFt;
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
    ...(fieldBufferFt === undefined
      ? {}
      : { permanentVegetatedBufferFt: fieldBufferFt }),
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
  // Freeboard is checked from stored levels, never from a caller flag; an
  // unsafe store cuts efficacy and records the same runoff violation so the
  // shared safety helper has a live caller in the spread path.
  const storageFacilities =
    flagged.extendedSystems?.manureStorage?.facilities ?? [];
  const unsafeStore = storageFacilities.some(
    (facility) =>
      !manureStorageSafe(
        facility.capacityKg,
        facility.levelKg,
        facility.capacityKg * MANURE_PROVISIONAL_FREEBOARD_PCT,
      ),
  );
  if (unsafeStore) {
    manureWarnings.push('unsafe_freeboard:storage_too_full');
    efficacyFactor *= 0.5;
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
  const record: DrawnApplicationRecord = {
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
    // The synchronous draw below is the single mass debit; the Night pass
    // skips flagged records so the same kilograms are never removed twice.
    storageDrawn: true,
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
    ...(flagged.fields[fieldIndex] ?? field),
    // Manure builds organic matter slowly (provisional rate, capped at 8%).
    soil: withOrganicMatter(
      applyNutrients(field.soil, scaled.soilApplication),
      (manureKg / Math.max(1, acres)) * 0.0001,
    ),
  };
  const poolDraw = removeManureFromPool(flagged, manureKg, herdId);
  if (poolDraw.removedKg < manureKg - 1e-9) {
    return {
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: { herdId, manureKg, availableManureKg: poolDraw.removedKg },
    };
  }
  const drawn = drawManureFromStorage(poolDraw.state, manureKg);
  // Display-only projection of the engine's application rules. Every number
  // here is read from manure-application/manure-management (or the same
  // engine helpers the spread above already called); the tool never derives
  // its own setback, winter window or plan threshold.
  const requiredWaterSetbackM =
    waterClass === undefined
      ? MANURE_SETBACK_M.waterM
      : manureSetbackMetres({
          waterClass,
          ...(incorporatedWithin24hSameDate === undefined
            ? {}
            : { incorporatedWithin24hSameDate }),
          ...(fieldBufferFt === undefined
            ? {}
            : { permanentVegetatedBufferFt: fieldBufferFt }),
        });
  const planRequired =
    mmpStatus === undefined
      ? {
          available: false as const,
          reason: 'animal facility catalog is unavailable',
          source: 'manure-management' as const,
        }
      : {
          available: true as const,
          required: mmpStatus.mmpRequired,
          classification: mmpStatus.classification,
          effectiveAnimalUnits: mmpStatus.effectiveAnimalUnits,
          thresholdAu: mmpStatus.thresholdAu,
          reason: mmpStatus.mmpRequired
            ? `effective ${mmpStatus.effectiveAnimalUnits} AU is at or above the ${mmpStatus.thresholdAu} AU threshold`
            : `effective ${mmpStatus.effectiveAnimalUnits} AU is below the ${mmpStatus.thresholdAu} AU threshold`,
          facilities: mmpStatus.facilities,
          facilityRead:
            mmpStatus.facilities.length === 0
              ? 'not_exposed_barn_card_only'
              : 'exposed',
          source: 'manure-management' as const,
        };
  const applicationRules = {
    setbacks: {
      waterClass: waterClass ?? null,
      requiredWaterM: requiredWaterSetbackM,
      requiredWellM: MANURE_SETBACK_M.wellM,
      requiredHouseM: MANURE_SETBACK_M.houseM,
      calibratedFeet: MANURE_SETBACK_FT,
      check: setback,
      source: 'manure-application' as const,
    },
    winterSpread: {
      snowCovered: MANURE_WINTER_RULES.snowCovered,
      frozenGround: MANURE_WINTER_RULES.frozenGround,
      appliesTo: MANURE_WINTER_RULES.appliesTo,
      exemption: MANURE_WINTER_RULES.exemption,
      provisionalCalendarBan: isWithinProvisionalWinterManureBan(
        state.clock.day,
      ),
      assessment: winterAssessment,
      source: 'manure-application' as const,
    },
    planRequired,
    nutrientEffects: {
      gross: {
        totalNitrogenLb: calculation.totalNitrogenLb,
        yearOneAvailableNitrogenLb: calculation.yearOneAvailableNitrogenLb,
        volatilizedNitrogenLb: calculation.volatilizedNitrogenLb,
        appliedNitrogenLb: calculation.appliedNitrogenLb,
        phosphorusP2o5Lb: calculation.phosphorusP2o5Lb,
        potassiumK2oLb: calculation.potassiumK2oLb,
      },
      efficacyFactor,
      applied: scaled,
      basis:
        'gross engine calculation recorded; efficacy factor applied once to soil',
      source: 'manure-application' as const,
    },
  };
  // The herd pool and storage level are the same mass, so both views are
  // debited synchronously before the application record is committed.
  return {
    state: {
      ...drawn,
      fields,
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
      applicationRules,
      evidenceStatus: 'provisional',
      nutrientEvidenceStatus: evidenceStatusFor(
        'manure-profile-nutrient-bands',
      ),
      ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
    },
  };
}

// @lat: [[tool-plumbing#Tool plumbing#System tool groups#Land and manure]]
// @lat: [[environmental-systems#Environmental systems#Manure application]]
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
    order: 19.05,
    tool: {
      name: 'issue_dnr_variance',
      domain: 'operations',
      action: 'issue_dnr_variance',
      phase: 'M/A/E',
      description:
        'Issue the state-authoritative emergency DNR winter-spread variance for a liquid-CFO operation. The variance is once per crop year and derived from persisted herd/catalog facts; caller year, day, kind and emergency_dnr_variance values are ignored.',
      invoke: (state, args) => {
        const ignored = [
          'yearIndex',
          'year',
          'day',
          'kind',
          'emergencyDnrVariance',
          'emergency_dnr_variance',
        ].filter((key) => asRecord(args)[key] !== undefined);
        const result = issueManureVariance(state, state.clock);
        return {
          state: result.state,
          code: result.ok ? 'OK' : result.code,
          data: result.ok
            ? { varianceId: result.id, ignoredArgs: ignored }
            : { ignoredArgs: ignored },
        };
      },
    },
  },
  {
    order: 19.1,
    tool: {
      name: 'activate_pollution_rider',
      domain: 'operations',
      action: 'activate_pollution_rider',
      phase: 'M/A/E',
      description:
        'Buy and persist a pollution-liability rider with a bounded cover cap; the published premium is debited once and the rider then absorbs spill penalties up to its cap.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const raw = input['capCents'] ?? input['riderCapCents'];
        const capCents =
          typeof raw === 'number' && Number.isSafeInteger(raw) ? raw : NaN;
        if (!Number.isSafeInteger(capCents) || capCents <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'capCents' },
          };
        }
        if (pollutionRiderFor(state).riderActive) {
          return {
            state,
            code: 'ALREADY_ACTIVE',
            data: pollutionRiderFor(state),
          };
        }
        const premiumCents = pollutionRiderPremiumCents(capCents);
        if (state.finance.cashCents < premiumCents) {
          return {
            state,
            code: 'INSUFFICIENT_CASH',
            data: {
              enablingTool: 'borrow_operating_line',
              premiumCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          'Pollution rider premium',
          [
            {
              accountId: 'insurance',
              direction: 'debit' as const,
              amountCents: premiumCents,
            },
            {
              accountId: 'cash',
              direction: 'credit' as const,
              amountCents: premiumCents,
            },
          ],
        );
        const funded: typeof state = {
          ...state,
          ledger,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
        };
        const next = activatePollutionRider(funded, capCents);
        return {
          state: next,
          code: 'OK',
          data: { ...pollutionRiderFor(next), premiumCents },
        };
      },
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
