/** Calculates Iowa confinement animal-unit capacity and provisional MMP fee quotes. */
import type {
  AnimalCatalog,
  ManureFacilityDefinition,
} from '../catalog/schemas.ts';
import type { FarmState, ManureFacilityInstanceState } from './state/types.ts';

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

/** Evaluates MMP applicability and fee quotes from fixed design capacity. */
export function manureManagementStatus(
  state: FarmState,
  catalog: AnimalCatalog,
) {
  const configuredFacilities =
    state.extendedSystems?.compliance?.manureFacilities ??
    STARTING_FACILITIES_BY_CONFIG[state.configId] ??
    [];
  const facilityCatalog = new Map(
    catalog.manure_facilities.map((facility) => [facility.id, facility]),
  );
  const facilities = configuredFacilities.map((instance) => {
    const definition = facilityCatalog.get(instance.facilityId);
    if (definition === undefined) {
      throw new TypeError(
        `unknown manure facility ${instance.facilityId} on instance ${instance.instanceId}`,
      );
    }
    return manureFacilityCapacity(instance, definition);
  });
  const animalUnitCapacity = facilities.reduce(
    (total, facility) => total + facility.contributingAu,
    0,
  );
  const mmpRequired = animalUnitCapacity > MMP_ANIMAL_UNIT_THRESHOLD;
  const mmpState = state.extendedSystems?.compliance?.manureManagementPlan;
  const annualFeeCents = mmpRequired
    ? manureManagementAnnualFeeCents(animalUnitCapacity)
    : 0;
  const annualFeeDueYearIndices = manureManagementAnnualFeeDueYears(
    state,
    mmpRequired,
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

  return {
    animalUnitCapacity,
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
    annualUpdateStatus: !mmpRequired
      ? 'not_required'
      : mmpState?.initialFiledAt === undefined
        ? 'initial_filing_required'
        : mmpState.anniversaryDayOfCropYear === undefined
          ? 'date_unavailable'
          : annualFeeDueYearIndices.length > 0
            ? 'due'
            : 'current',
    anniversaryMonth,
    manureApplicationRecordCount: manureApplications.length,
    annualUpdateEnforcement: 'unconfigured',
    feeCollection: 'implemented_provisional_simulation_only',
    filingWorkflow: 'simulation_recorded_unverified',
    externalSubmission: 'not_performed',
    constructionPermitReviewRequired: animalUnitCapacity >= 1_000,
    masterMatrixReviewRequired: animalUnitCapacity >= 1_000,
    constructionPermitEnforcement: 'unconfigured',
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
  const anniversaryDay = plan?.anniversaryDayOfCropYear;
  if (
    !mmpRequired ||
    plan?.initialFiledAt === undefined ||
    anniversaryDay === undefined
  ) {
    return [];
  }

  const dueYears: number[] = [];
  for (
    let yearIndex = plan.initialFiledAt.yearIndex + 1;
    yearIndex <= state.clock.yearIndex;
    yearIndex += 1
  ) {
    const anniversaryReached =
      yearIndex < state.clock.yearIndex || state.clock.day >= anniversaryDay;
    const alreadyPaidThrough =
      plan.lastAnnualFeePaidYearIndex !== undefined &&
      yearIndex <= plan.lastAnnualFeePaidYearIndex;
    if (anniversaryReached && !alreadyPaidThrough) {
      dueYears.push(yearIndex);
    }
  }
  return dueYears;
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
