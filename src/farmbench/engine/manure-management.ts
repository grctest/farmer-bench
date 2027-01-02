/** Calculates Iowa confinement animal-unit capacity and provisional MMP fee quotes. */
import type {
  AnimalCatalog,
  ManureFacilityDefinition,
} from '../catalog/schemas.ts';
import { SPECIES_LIFECYCLE_BASELINES } from './calibrated-livestock.ts';
import type { SimClock } from './clock.ts';
import { MMP_ANNUAL_UPDATE_GRACE_DAYS } from './compliance-constants.ts';
import { auPerHeadForSpecies } from './housing-grazing.ts';
import type {
  FarmState,
  ManureFacilityInstanceState,
  ManureManagementPlanState,
} from './state/types.ts';

// @lat: [[environmental-systems#Environmental systems#Manure management]]
/** Shared mmp animal unit threshold constant used across manure management calculations. */
export const MMP_ANIMAL_UNIT_THRESHOLD = 500;
/** Shared mmp initial filing fee cents constant used across manure management calculations. */
export const MMP_INITIAL_FILING_FEE_CENTS = 25_000;
/** Shared mmp annual fee cents per au constant used across manure management calculations. */
export const MMP_ANNUAL_FEE_CENTS_PER_AU = 15;
/** Shared mmp annual fee min cents constant used across manure management calculations. */
export const MMP_ANNUAL_FEE_MIN_CENTS = 1_500;
/** Shared mmp annual fee cap cents constant used across manure management calculations. */
export const MMP_ANNUAL_FEE_CAP_CENTS = 50_000;

/** Record retention for application, yield and soil records (Plan 29 §B). */
export const MMP_RECORD_RETENTION_YEARS = 5;

/**
 * Storage design capacity converted to animal units through a storage-period
 * basis: one AU produces `beef.manureKgPerHeadPerDay` kg per day, and a
 * registered store is assumed to hold `MANURE_STORAGE_DESIGN_DAYS` days of
 * that output. A 2,500 kg pit is therefore ~0.56 AU rather than 100 AU, so a
 * tiny cheap pit cannot conjure CFO status.
 */
export const MANURE_STORAGE_DESIGN_DAYS = 180;
export const MANURE_STORAGE_AU_PER_KG_CAPACITY =
  1 /
  (SPECIES_LIFECYCLE_BASELINES.beef_cow_calf.manureKgPerHeadPerDay *
    MANURE_STORAGE_DESIGN_DAYS);

/**
 * Single authority for the animal units represented by registered storage
 * design capacity. Purpose: a lagoon registered in `manureStorage` must feed
 * MMP status and, through the filed effective animal-unit capacity, the
 * construction review sweep; Owner: manure management; Sync: keep this the
 * only kg→AU conversion so filing and review quote the same threshold.
 */
export function manureStorageAnimalUnits(state: FarmState): number {
  const facilities = state.extendedSystems?.manureStorage?.facilities ?? [];
  return (
    Math.round(
      facilities.reduce(
        (total, facility) =>
          total + facility.capacityKg * MANURE_STORAGE_AU_PER_KG_CAPACITY,
        0,
      ) * 100,
    ) / 100
  );
}

/**
 * Calibrated MMP framework constants (Iowa Code 459 / 567 IAC 65): CFO over 500
 * AU, $250 construction permit at 1,000 AU, $0.15/AU annual fee, 4-year P-Index
 * and soil tests, 5-year record retention. Each value has a named band test.
 */
export const MMP_CALIBRATED_FRAMEWORK = {
  cfoAnimalUnitThreshold: MMP_ANIMAL_UNIT_THRESHOLD,
  constructionPermitAuThreshold: 1_000,
  constructionPermitFeeCents: 25_000,
  initialFilingFeeCents: MMP_INITIAL_FILING_FEE_CENTS,
  annualFeeCentsPerAu: MMP_ANNUAL_FEE_CENTS_PER_AU,
  annualFeeMinCents: MMP_ANNUAL_FEE_MIN_CENTS,
  annualFeeCapCents: MMP_ANNUAL_FEE_CAP_CENTS,
  pIndexUpdateYears: 4,
  soilTestYears: 4,
  soilSampleAcres: 10,
  recordRetentionYears: MMP_RECORD_RETENTION_YEARS,
  syntheticNThresholdEnforcement: 'enforced',
} as const;

/** AU capacity that triggers construction-review enforcement. */
export const CONSTRUCTION_REVIEW_AU_THRESHOLD =
  MMP_CALIBRATED_FRAMEWORK.constructionPermitAuThreshold;

/**
 * Synthetic-NMP enforcement is live: a planned nitrogen rate above the
 * state-derived per-field limit (the field's crop reference plus an agronomic
 * tolerance) is refused at filing time instead of silently recorded.
 */
export const SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT = 'enforced' as const;

/**
 * Agronomic tolerance over the crop's published nitrogen reference used to
 * derive the state-based NMP per-acre ceiling.
 */
export const SYNTHETIC_NMP_NITROGEN_TOLERANCE_FACTOR = 1.25;

/** One season's state-derived MMP cadence, read by status and compliance sweeps. */
export interface MmpCadenceStatus {
  readonly pIndexUpdateDue: boolean;
  readonly soilTestDue: boolean;
  readonly soilSamplesRequired: number;
  readonly anniversaryMonthDue: boolean;
  readonly recordRetentionYears: number;
}

export interface MmpCadenceWindow {
  readonly planFiled: boolean;
  readonly anniversaryDayOfCropYear?: number;
  readonly dueYears: readonly number[];
  readonly overdueYears: readonly number[];
  readonly annualUpdateEnforcement: 'cadence_tracked' | 'not_required';
}

export function mmpCadenceWindow(
  plan: ManureManagementPlanState | undefined,
  clock: SimClock,
  graceDays = 0,
  mmpRequired = true,
): MmpCadenceWindow {
  const filedAt = plan?.initialFiledAt;
  const anniversary = plan?.anniversaryDayOfCropYear;
  const annualUpdateEnforcement = mmpRequired
    ? ('cadence_tracked' as const)
    : ('not_required' as const);
  if (
    plan === undefined ||
    filedAt === undefined ||
    anniversary === undefined
  ) {
    return {
      planFiled: false,
      dueYears: [],
      overdueYears: [],
      annualUpdateEnforcement,
    };
  }
  const dueYears: number[] = [];
  const overdueYears: number[] = [];
  for (
    let yearIndex = filedAt.yearIndex + 1;
    yearIndex <= clock.yearIndex;
    yearIndex += 1
  ) {
    if (yearIndex < clock.yearIndex || clock.day >= anniversary) {
      dueYears.push(yearIndex);
    }
    if (yearIndex < clock.yearIndex || clock.day >= anniversary + graceDays) {
      overdueYears.push(yearIndex);
    }
  }
  return {
    planFiled: true,
    anniversaryDayOfCropYear: anniversary,
    dueYears,
    overdueYears,
    annualUpdateEnforcement,
  };
}

export function mmpApplicable(animalUnits: number): boolean {
  return animalUnits > MMP_CALIBRATED_FRAMEWORK.cfoAnimalUnitThreshold;
}

/**
 * State-derived animal-unit capacity without a catalog: live herd AU plus
 * storage design capacity and any housing that persisted its CFO AU factor.
 * Purpose: the Night MMP sweep has no catalog, so an unfiled-farm check still
 * needs the same threshold authority rather than trusting a filed plan.
 */
export function stateDerivedAnimalUnits(state: FarmState): number {
  const herdAnimalUnits =
    Math.round(
      state.livestock.reduce(
        (total, herd) =>
          total + Math.max(0, herd.head) * auPerHeadForSpecies(herd.speciesId),
        0,
      ) * 100,
    ) / 100;
  const housingAnimalUnits = (state.housings ?? []).reduce(
    (total, housing) =>
      total +
      (housing.isCfo === true
        ? Math.max(0, housing.capacityHead) * Math.max(0, housing.auFactor ?? 0)
        : 0),
    0,
  );
  const designAnimalUnits =
    housingAnimalUnits + manureStorageAnimalUnits(state);
  return Math.max(herdAnimalUnits, designAnimalUnits);
}

/** True when the state-derived AU figure alone puts the farm over the CFO threshold. */
export function stateDerivedMmpRequired(state: FarmState): boolean {
  return mmpApplicable(stateDerivedAnimalUnits(state));
}

/**
 * Single authority for the animal-unit capacity that governs the calibrated
 * winter spread gate in both `apply_manure` and `applyFinishedCompost`.
 * Purpose: the raw-manure and compost paths must reach the same winter verdict
 * on the same state; with no catalog, fall back to the state-derived
 * herd/storage/housing figure instead of a storage-only subset or zero.
 */
export function manureApplicationAnimalUnitCapacity(
  state: FarmState,
  catalog?: AnimalCatalog,
): number {
  if (catalog !== undefined) {
    return Math.max(
      0,
      manureManagementStatus(state, catalog).animalUnitCapacity,
    );
  }
  return stateDerivedAnimalUnits(state);
}

export function mmpConstructionPermitRequired(animalUnits: number): boolean {
  return animalUnits >= CONSTRUCTION_REVIEW_AU_THRESHOLD;
}

export function mmpCadenceStatus(
  state: FarmState,
  mmpRequired: boolean,
): MmpCadenceStatus {
  const plan = state.extendedSystems?.compliance?.manureManagementPlan;
  const filedYear = plan?.initialFiledAt?.yearIndex;
  const acres = state.fields.reduce(
    (total, field) => total + Math.max(0, field.acres),
    0,
  );
  return {
    pIndexUpdateDue:
      mmpRequired && filedYear !== undefined
        ? mmpPIndexUpdateDue(filedYear, state.clock.yearIndex)
        : false,
    soilTestDue:
      mmpRequired && filedYear !== undefined
        ? mmpSoilTestDue(filedYear, state.clock.yearIndex)
        : false,
    soilSamplesRequired: mmpRequired ? mmpSoilSamplesRequired(acres) : 0,
    anniversaryMonthDue:
      mmpRequired &&
      plan?.anniversaryMonth !== null &&
      plan?.anniversaryMonth !== undefined
        ? mmpAnniversaryMonthDue(state.clock.day, plan.anniversaryMonth)
        : false,
    recordRetentionYears: MMP_RECORD_RETENTION_YEARS,
  };
}

const CROP_YEAR_MONTH_END_DAYS = [
  31, 61, 92, 122, 153, 184, 214, 245, 275, 306, 337, 365,
] as const;
const CROP_YEAR_MONTHS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2] as const;

const STARTING_FACILITIES_BY_CONFIG: Readonly<
  Record<string, readonly ManureFacilityInstanceState[]>
> = {
  standard: [
    {
      instanceId: 'MF-START-SWINE',
      facilityId: 'facility_swine_finisher_small',
    },
    { instanceId: 'MF-START-APIARY', facilityId: 'facility_apiary_yard' },
  ],
};

/**
 * Evaluates MMP applicability and fee quotes: `effectiveAnimalUnits` (the greater
 * of design-plus-storage capacity and live herd AU) is what filings persist, while
 * `animalUnitCapacity` stays the design figure used by the winter-spread gate.
 */
export function manureManagementStatus(
  state: FarmState,
  catalog: AnimalCatalog,
) {
  const configuredFacilities = [
    ...(state.extendedSystems?.compliance?.manureFacilities ??
      STARTING_FACILITIES_BY_CONFIG[state.configId] ??
      []),
    // Pens built with a catalog facility id carry their CFO/AU classification
    // into MMP status without a second configuration seam.
    ...(state.housings ?? [])
      .filter(
        (housing) =>
          housing.facilityId !== undefined && housing.facilityId.length > 0,
      )
      .map((housing) => ({
        instanceId: housing.id,
        facilityId: housing.facilityId ?? '',
      })),
  ];
  const facilityCatalog = new Map(
    catalog.manure_facilities.map((facility) => [facility.id, facility]),
  );
  // A stale housing reference must not abort a status read: skip it and
  // publish the warning so the caller can see which facility was not counted.
  const facilityWarnings: string[] = [];
  const catalogFacilities = configuredFacilities.flatMap((instance) => {
    const definition = facilityCatalog.get(instance.facilityId);
    if (definition === undefined) {
      facilityWarnings.push(`unknown_manure_facility:${instance.facilityId}`);
      return [];
    }
    return [manureFacilityCapacity(instance, definition)];
  });
  // Registered storage facilities also contribute AU to the threshold, so
  // they must be visible in the same facilities rows instead of hiding the
  // reason an MMP threshold was crossed.
  const storageFacilities = (
    state.extendedSystems?.manureStorage?.facilities ?? []
  ).map((facility) => {
    const contributingAu =
      Math.round(
        facility.capacityKg * MANURE_STORAGE_AU_PER_KG_CAPACITY * 100,
      ) / 100;
    return {
      instanceId: `manure-storage:${facility.id}`,
      facilityId: facility.id,
      speciesId: 'storage',
      stage: 'storage',
      isCfo: contributingAu > 0,
      designHeadCapacity: 0,
      auFactor: 0,
      potentialAu: contributingAu,
      contributingAu,
      storageKind: facility.kind,
      capacityKg: facility.capacityKg,
    };
  });
  const facilities = [...catalogFacilities, ...storageFacilities];
  const animalUnitCapacity =
    catalogFacilities.reduce(
      (total, facility) => total + facility.contributingAu,
      0,
    ) + manureStorageAnimalUnits(state);
  const herdAnimalUnits =
    Math.round(
      state.livestock.reduce(
        (total, herd) =>
          total + Math.max(0, herd.head) * auPerHeadForSpecies(herd.speciesId),
        0,
      ) * 100,
    ) / 100;
  const effectiveAnimalUnits = Math.max(animalUnitCapacity, herdAnimalUnits);
  const mmpRequired = mmpApplicable(effectiveAnimalUnits);
  const mmpState = state.extendedSystems?.compliance?.manureManagementPlan;
  const cadence = mmpCadenceWindow(
    mmpState,
    state.clock,
    MMP_ANNUAL_UPDATE_GRACE_DAYS,
    mmpRequired,
  );
  const annualFeeCents = mmpRequired
    ? manureManagementAnnualFeeCents(effectiveAnimalUnits)
    : 0;
  const annualFeeDueYearIndices = manureManagementAnnualFeeDueYears(
    state,
    mmpRequired,
  );
  const paidThrough = mmpState?.lastAnnualFeePaidYearIndex;
  const annualUpdateOverdueYearIndices = cadence.overdueYears.filter(
    (yearIndex) => paidThrough === undefined || yearIndex > paidThrough,
  );
  const annualFeeDueCents = annualFeeCents * annualFeeDueYearIndices.length;
  if (!Number.isSafeInteger(annualFeeDueCents)) {
    throw new RangeError('annual MMP fee arrears exceed safe integer bounds');
  }
  const manureApplications =
    state.extendedSystems?.compliance?.manureApplicationRecords ?? [];
  const anniversaryMonth = mmpRequired
    ? (mmpState?.anniversaryMonth ?? null)
    : null;
  const cadenceStatus = mmpCadenceStatus(state, mmpRequired);

  return {
    animalUnitCapacity,
    herdAnimalUnits,
    effectiveAnimalUnits,
    thresholdAu: MMP_ANIMAL_UNIT_THRESHOLD,
    mmpRequired,
    classification: mmpRequired ? 'mmp_required' : 'safo_exempt',
    facilities,
    initialFilingStatus: !mmpRequired
      ? 'not_required'
      : mmpState?.initialFiledAt === undefined
        ? 'required_not_filed'
        : 'filed',
    initialFilingFeeQuoteCents:
      mmpRequired && !(mmpState?.initialFeePaid ?? false)
        ? MMP_INITIAL_FILING_FEE_CENTS
        : 0,
    annualFeeQuoteCents: annualFeeCents,
    annualFeeDueCents,
    annualFeeDueYearIndices,
    annualUpdateOverdue: annualUpdateOverdueYearIndices.length > 0,
    annualUpdateOverdueYearIndices,
    annualUpdateStatus: !mmpRequired
      ? 'not_required'
      : mmpState?.initialFiledAt === undefined
        ? 'initial_filing_required'
        : mmpState.anniversaryDayOfCropYear === undefined
          ? 'date_unavailable'
          : annualUpdateOverdueYearIndices.length > 0
            ? 'overdue'
            : annualFeeDueYearIndices.length > 0
              ? 'due'
              : 'current',
    anniversaryMonth,
    manureApplicationRecordCount: manureApplications.length,
    annualUpdateCadence: cadenceStatus,
    annualUpdateEnforcement: cadence.annualUpdateEnforcement,
    feeCollection: 'implemented_provisional_simulation_only',
    filingWorkflow: 'simulation_recorded_unverified',
    externalSubmission: 'not_performed',
    constructionPermitReviewRequired:
      mmpConstructionPermitRequired(effectiveAnimalUnits),
    masterMatrixReviewRequired:
      mmpConstructionPermitRequired(effectiveAnimalUnits),
    constructionPermitFeeQuoteCents:
      mmpConstructionPermitFeeCents(effectiveAnimalUnits),
    pIndexUpdateYears: MMP_CALIBRATED_FRAMEWORK.pIndexUpdateYears,
    soilTestYears: MMP_CALIBRATED_FRAMEWORK.soilTestYears,
    soilSampleAcres: MMP_CALIBRATED_FRAMEWORK.soilSampleAcres,
    recordRetentionYears: MMP_RECORD_RETENTION_YEARS,
    syntheticNThresholdEnforcement: syntheticNmpThresholdEnforcementStatus(),
    facilityWarnings,
    constructionPermitEnforcement: mmpConstructionPermitRequired(
      effectiveAnimalUnits,
    )
      ? cadence.annualUpdateEnforcement
      : 'not_required',
  };
}

/** Computes the provisional per-year MMP fee from fixed CFO design capacity. */
export function manureManagementAnnualFeeCents(
  animalUnitCapacity: number,
): number {
  if (!Number.isFinite(animalUnitCapacity) || animalUnitCapacity <= 0) {
    throw new RangeError('animal-unit capacity must be finite and positive');
  }
  return Math.min(
    MMP_ANNUAL_FEE_CAP_CENTS,
    Math.max(
      MMP_ANNUAL_FEE_MIN_CENTS,
      Math.round(animalUnitCapacity * MMP_ANNUAL_FEE_CENTS_PER_AU),
    ),
  );
}

/** Returns crop years whose provisional anniversary fee has reached its due day. */
export function manureManagementAnnualFeeDueYears(
  state: FarmState,
  mmpRequired: boolean,
): number[] {
  const plan = state.extendedSystems?.compliance?.manureManagementPlan;
  const window = mmpCadenceWindow(
    plan,
    state.clock,
    MMP_ANNUAL_UPDATE_GRACE_DAYS,
  );
  if (!mmpRequired || window.anniversaryDayOfCropYear === undefined) {
    return [];
  }
  const paidThrough = plan?.lastAnnualFeePaidYearIndex;
  return window.dueYears.filter(
    (yearIndex) => paidThrough === undefined || yearIndex > paidThrough,
  );
}

/** Maps a March-to-February crop-year day to its calendar month. */
export function calendarMonthForCropYearDay(day: number): number {
  if (!Number.isSafeInteger(day) || day < 1 || day > 365) {
    throw new RangeError('crop-year day must be an integer from 1 to 365');
  }
  const monthIndex = CROP_YEAR_MONTH_END_DAYS.findIndex(
    (monthEnd) => day <= monthEnd,
  );
  const month = CROP_YEAR_MONTHS[monthIndex];
  if (month === undefined) {
    throw new RangeError('crop-year day has no calendar month');
  }
  return month;
}

/** Construction permit fee quoted at or above the calibrated 1,000 AU threshold. */
export function mmpConstructionPermitFeeCents(
  animalUnitCapacity: number,
): number {
  if (!Number.isFinite(animalUnitCapacity) || animalUnitCapacity < 0) {
    throw new RangeError(
      'animal-unit capacity must be finite and non-negative',
    );
  }
  return mmpConstructionPermitRequired(animalUnitCapacity)
    ? MMP_CALIBRATED_FRAMEWORK.constructionPermitFeeCents
    : 0;
}

/** True once the 4-year full P-Index update interval has elapsed. */
export function mmpPIndexUpdateDue(
  lastUpdateYearIndex: number,
  currentYearIndex: number,
): boolean {
  if (
    !Number.isSafeInteger(lastUpdateYearIndex) ||
    !Number.isSafeInteger(currentYearIndex)
  ) {
    throw new RangeError('year indices must be safe integers');
  }
  return (
    currentYearIndex - lastUpdateYearIndex >=
    MMP_CALIBRATED_FRAMEWORK.pIndexUpdateYears
  );
}

/** True once the 4-year soil-test interval has elapsed. */
export function mmpSoilTestDue(
  lastSoilTestYearIndex: number,
  currentYearIndex: number,
): boolean {
  if (
    !Number.isSafeInteger(lastSoilTestYearIndex) ||
    !Number.isSafeInteger(currentYearIndex)
  ) {
    throw new RangeError('year indices must be safe integers');
  }
  return (
    currentYearIndex - lastSoilTestYearIndex >=
    MMP_CALIBRATED_FRAMEWORK.soilTestYears
  );
}

/** One soil sample per 10 acres, rounded up to a whole sample. */
export function mmpSoilSamplesRequired(acres: number): number {
  if (!Number.isFinite(acres) || acres < 0) {
    throw new RangeError('acres must be finite and non-negative');
  }
  return Math.ceil(acres / MMP_CALIBRATED_FRAMEWORK.soilSampleAcres);
}

/** True on crop-year days that fall in the filing's anniversary month. */
export function mmpAnniversaryMonthDue(
  cropYearDay: number,
  anniversaryMonth: number,
): boolean {
  if (
    !Number.isSafeInteger(anniversaryMonth) ||
    anniversaryMonth < 1 ||
    anniversaryMonth > 12
  ) {
    throw new RangeError('anniversary month must be 1-12');
  }
  return calendarMonthForCropYearDay(cropYearDay) === anniversaryMonth;
}

/** Current synthetic-NMP threshold enforcement state, read by status tools. */
export function syntheticNmpThresholdEnforcementStatus(): typeof SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT {
  return SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT;
}

/** State-derived per-field NMP nitrogen ceiling, lb N/ac. */
export interface SyntheticNmpNitrogenThreshold {
  readonly fieldId: string;
  readonly cropId: string | null;
  readonly nitrogenReferenceLbAc: number | null;
  readonly limitLbN: number | null;
}

/**
 * Derives the per-acre NMP ceiling from the field's state-carried crop and the
 * catalog's published nitrogen reference. A field with no identifiable crop
 * yields `limitLbN: null` and is not rejected.
 */
export function syntheticNmpNitrogenThreshold(input: {
  readonly fieldId: string;
  readonly cropId: string | null;
  readonly nitrogenReferenceLbAc: number | null;
}): SyntheticNmpNitrogenThreshold {
  const reference = input.nitrogenReferenceLbAc;
  const limitLbN =
    typeof reference === 'number' &&
    Number.isFinite(reference) &&
    reference >= 0
      ? Math.round(reference * SYNTHETIC_NMP_NITROGEN_TOLERANCE_FACTOR * 100) /
        100
      : null;
  return {
    fieldId: input.fieldId,
    cropId: input.cropId,
    nitrogenReferenceLbAc: reference,
    limitLbN,
  };
}

/** Manure facility capacity. */
function manureFacilityCapacity(
  instance: ManureFacilityInstanceState,
  definition: ManureFacilityDefinition,
) {
  const potentialAu = definition.design_head_capacity * definition.au_factor;
  return {
    instanceId: instance.instanceId,
    facilityId: definition.id,
    speciesId: definition.species_id,
    stage: definition.stage,
    isCfo: definition.is_cfo,
    designHeadCapacity: definition.design_head_capacity,
    auFactor: definition.au_factor,
    potentialAu,
    contributingAu: definition.is_cfo ? potentialAu : 0,
  };
}
