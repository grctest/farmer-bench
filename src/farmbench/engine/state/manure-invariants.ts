/** Validates retained manure-application records. */
import { clockAtTick, PHASES, type SimClock } from '../clock.ts';
import {
  MMP_RECORD_RETENTION_YEARS,
  mmpApplicable,
} from '../manure-management.ts';
import {
  MAX_COMPOST_WINDROWS,
  MAX_MANURE_FACILITIES,
  MAX_MANURE_HAULS,
} from '../manure-storage.ts';
import type {
  FarmState,
  ManureApplicationRecord,
  ManureManagementPlanFiling,
  ManureManagementPlanState,
} from './types.ts';

const APPLICATION_METHODS = new Set([
  'immediate_incorporation',
  'incorporated_within_1_to_4_days',
  'surface_broadcast',
]);

// @lat: [[invariants#Invariants#Sensing, water, waste, manure]]
/** Rejects malformed or chronologically inconsistent manure records. */
export function assertManureApplicationRecords(
  records: readonly ManureApplicationRecord[] | undefined,
  currentClock: SimClock,
): void {
  if (records === undefined) return;
  if (!Array.isArray(records)) {
    throw new TypeError('manure application records must be an array');
  }

  const ids = new Set<string>();
  for (const application of records) {
    if (
      application === null ||
      typeof application !== 'object' ||
      application.appliedAt === null ||
      typeof application.appliedAt !== 'object'
    ) {
      throw new TypeError('manure application record is invalid');
    }

    const appliedAt = application.appliedAt;
    if (
      typeof application.id !== 'string' ||
      application.id.length === 0 ||
      ids.has(application.id) ||
      typeof application.herdId !== 'string' ||
      application.herdId.length === 0 ||
      typeof application.speciesId !== 'string' ||
      application.speciesId.length === 0 ||
      typeof application.fieldId !== 'string' ||
      application.fieldId.length === 0 ||
      typeof application.manureProfileId !== 'string' ||
      application.manureProfileId.length === 0 ||
      !Number.isFinite(application.manureKg) ||
      application.manureKg <= 0 ||
      !Number.isFinite(application.acres) ||
      application.acres <= 0 ||
      !APPLICATION_METHODS.has(application.applicationMethod) ||
      application.evidenceStatus !== 'provisional' ||
      application.appliedAt.yearIndex > currentClock.yearIndex ||
      application.appliedAt.day < 1 ||
      application.appliedAt.day > 365 ||
      !PHASES.includes(application.appliedAt.phase) ||
      !Number.isSafeInteger(application.appliedAt.ticks) ||
      application.appliedAt.ticks < 0 ||
      application.appliedAt.ticks > currentClock.ticks
    ) {
      throw new TypeError('manure application record is invalid');
    }

    const nutrientValues = [
      application.totalNitrogenLb,
      application.yearOneAvailableNitrogenLb,
      application.volatilizedNitrogenLb,
      application.appliedNitrogenLb,
      application.phosphorusP2o5Lb,
      application.potassiumK2oLb,
      application.appliedNitrogenLbPerAcre,
      application.phosphorusP2o5LbPerAcre,
      application.potassiumK2oLbPerAcre,
    ];
    if (
      nutrientValues.some((value) => !Number.isFinite(value) || value < 0) ||
      application.yearOneAvailableNitrogenLb >
        application.totalNitrogenLb + 1e-9 ||
      application.volatilizedNitrogenLb >
        application.yearOneAvailableNitrogenLb + 1e-9 ||
      Math.abs(
        application.appliedNitrogenLb -
          (application.yearOneAvailableNitrogenLb -
            application.volatilizedNitrogenLb),
      ) > 1e-9 ||
      Math.abs(
        application.appliedNitrogenLbPerAcre * application.acres -
          application.appliedNitrogenLb,
      ) > 1e-8 ||
      Math.abs(
        application.phosphorusP2o5LbPerAcre * application.acres -
          application.phosphorusP2o5Lb,
      ) > 1e-8 ||
      Math.abs(
        application.potassiumK2oLbPerAcre * application.acres -
          application.potassiumK2oLb,
      ) > 1e-8
    ) {
      throw new TypeError('manure application nutrient record is invalid');
    }

    const clockAtApplication = clockAtTick(appliedAt.ticks);
    if (
      clockAtApplication.yearIndex !== appliedAt.yearIndex ||
      clockAtApplication.day !== appliedAt.day ||
      clockAtApplication.phase !== appliedAt.phase
    ) {
      throw new TypeError('manure application date is inconsistent');
    }
    ids.add(application.id);
  }
}

/** Validates retained MMP filing receipts and their manure-record references. */
export function assertManureManagementPlanState(
  plan: ManureManagementPlanState | undefined,
  manureApplications: readonly ManureApplicationRecord[] | undefined,
  currentClock: SimClock,
): void {
  if (plan === undefined) return;
  if (
    typeof plan.initialFeePaid !== 'boolean' ||
    (plan.anniversaryMonth !== null &&
      (!Number.isSafeInteger(plan.anniversaryMonth) ||
        plan.anniversaryMonth < 1 ||
        plan.anniversaryMonth > 12)) ||
    (plan.anniversaryDayOfCropYear !== undefined &&
      (!Number.isSafeInteger(plan.anniversaryDayOfCropYear) ||
        plan.anniversaryDayOfCropYear < 1 ||
        plan.anniversaryDayOfCropYear > 365)) ||
    (plan.initialFeePaid && plan.initialFiledAt === undefined) ||
    (plan.initialFiledAt !== undefined &&
      (plan.initialFiledAt === null ||
        typeof plan.initialFiledAt !== 'object' ||
        !Number.isSafeInteger(plan.initialFiledAt.yearIndex) ||
        plan.initialFiledAt.yearIndex < -1 ||
        plan.initialFiledAt.yearIndex > currentClock.yearIndex ||
        !Number.isSafeInteger(plan.initialFiledAt.day) ||
        plan.initialFiledAt.day < 1 ||
        plan.initialFiledAt.day > 365 ||
        !PHASES.includes(plan.initialFiledAt.phase) ||
        !Number.isSafeInteger(plan.initialFiledAt.ticks) ||
        plan.initialFiledAt.ticks < 0 ||
        plan.initialFiledAt.ticks > currentClock.ticks ||
        !plan.initialFeePaid)) ||
    (plan.lastAnnualFeePaidYearIndex !== undefined &&
      (!Number.isSafeInteger(plan.lastAnnualFeePaidYearIndex) ||
        plan.lastAnnualFeePaidYearIndex < -1 ||
        plan.lastAnnualFeePaidYearIndex > currentClock.yearIndex ||
        plan.initialFiledAt === undefined))
  ) {
    throw new TypeError('manure management plan state is invalid');
  }
  if (plan.initialFiledAt !== undefined && plan.initialFiledAt.yearIndex >= 0) {
    const filedAt = clockAtTick(plan.initialFiledAt.ticks);
    if (
      filedAt.yearIndex !== plan.initialFiledAt.yearIndex ||
      filedAt.day !== plan.initialFiledAt.day ||
      filedAt.phase !== plan.initialFiledAt.phase
    ) {
      throw new TypeError('manure management plan filing date is inconsistent');
    }
  }

  const filings = plan.filings;
  if (filings === undefined) return;
  if (!Array.isArray(filings)) {
    throw new TypeError('manure management plan filings must be an array');
  }
  const applicationById = new Map(
    (manureApplications ?? []).map((application) => [
      application.id,
      application,
    ]),
  );
  const filingIds = new Set<string>();
  const initialFilings: ManureManagementPlanFiling[] = [];
  let latestAnnualYear: number | undefined;
  for (const filing of filings) {
    if (
      filing === null ||
      typeof filing !== 'object' ||
      typeof filing.id !== 'string' ||
      filing.id.length === 0 ||
      filingIds.has(filing.id) ||
      (filing.kind !== 'initial' && filing.kind !== 'annual_update') ||
      filing.filedAt === null ||
      typeof filing.filedAt !== 'object' ||
      !Number.isSafeInteger(filing.filedAt.yearIndex) ||
      filing.filedAt.yearIndex < -1 ||
      !Number.isSafeInteger(filing.filedAt.ticks) ||
      filing.filedAt.ticks < 0 ||
      filing.filedAt.ticks > currentClock.ticks ||
      filing.filedAt.yearIndex > currentClock.yearIndex ||
      !Number.isSafeInteger(filing.filedAt.day) ||
      filing.filedAt.day < 1 ||
      filing.filedAt.day > 365 ||
      !PHASES.includes(filing.filedAt.phase) ||
      !Array.isArray(filing.coveredCropYearIndices) ||
      filing.coveredCropYearIndices.length === 0 ||
      !Number.isFinite(filing.animalUnitCapacity) ||
      !mmpApplicable(filing.animalUnitCapacity) ||
      !Array.isArray(filing.facilityInstanceIds) ||
      !Array.isArray(filing.manureApplicationRecordIds) ||
      !Number.isSafeInteger(filing.feeCents) ||
      filing.feeCents <= 0 ||
      !Number.isSafeInteger(filing.recordsRetainedThroughYearIndex) ||
      filing.recordsRetainedThroughYearIndex !==
        filing.filedAt.yearIndex + MMP_RECORD_RETENTION_YEARS ||
      filing.submissionStatus !== 'simulation_recorded_unverified'
    ) {
      throw new TypeError('manure management plan filing is invalid');
    }

    if (filing.filedAt.yearIndex >= 0) {
      const filedAt = clockAtTick(filing.filedAt.ticks);
      if (
        filedAt.yearIndex !== filing.filedAt.yearIndex ||
        filedAt.day !== filing.filedAt.day ||
        filedAt.phase !== filing.filedAt.phase
      ) {
        throw new TypeError(
          `manure management plan filing ${filing.id} has an inconsistent date`,
        );
      }
    }
    filingIds.add(filing.id);
    const coveredYears = new Set<number>();
    for (const yearIndex of filing.coveredCropYearIndices) {
      if (
        !Number.isSafeInteger(yearIndex) ||
        yearIndex < -1 ||
        yearIndex > currentClock.yearIndex ||
        yearIndex > filing.filedAt.yearIndex ||
        coveredYears.has(yearIndex)
      ) {
        throw new TypeError(
          `manure management plan filing ${filing.id} has invalid covered years`,
        );
      }
      if (
        filing.kind === 'annual_update' &&
        (plan.initialFiledAt === undefined ||
          yearIndex <= plan.initialFiledAt.yearIndex)
      ) {
        throw new TypeError(
          `manure management plan filing ${filing.id} has a pre-initial update year`,
        );
      }
      coveredYears.add(yearIndex);
    }
    const facilityInstanceIds: readonly string[] = filing.facilityInstanceIds;
    const facilityIds = new Set<string>();
    for (const instanceId of facilityInstanceIds) {
      if (
        typeof instanceId !== 'string' ||
        instanceId.length === 0 ||
        facilityIds.has(instanceId)
      ) {
        throw new TypeError(
          `manure management plan filing ${filing.id} has invalid facilities`,
        );
      }
      facilityIds.add(instanceId);
    }

    const applicationIds = new Set<string>();
    for (const applicationId of filing.manureApplicationRecordIds) {
      const application = applicationById.get(applicationId);
      if (
        typeof applicationId !== 'string' ||
        applicationId.length === 0 ||
        applicationIds.has(applicationId) ||
        application === undefined ||
        !coveredYears.has(application.appliedAt.yearIndex) ||
        application.appliedAt.ticks > filing.filedAt.ticks
      ) {
        throw new TypeError(
          `manure management plan filing ${filing.id} has an invalid manure record`,
        );
      }
      applicationIds.add(applicationId);
    }

    if (filing.kind === 'initial') {
      initialFilings.push(filing);
    } else {
      for (const yearIndex of coveredYears) {
        latestAnnualYear =
          latestAnnualYear === undefined
            ? yearIndex
            : Math.max(latestAnnualYear, yearIndex);
      }
    }
  }

  if (
    initialFilings.length > 1 ||
    (initialFilings.length === 1 &&
      (plan.initialFiledAt === undefined ||
        initialFilings[0]?.filedAt.ticks !== plan.initialFiledAt.ticks)) ||
    (plan.lastAnnualFeePaidYearIndex !== undefined &&
      latestAnnualYear !== plan.lastAnnualFeePaidYearIndex)
  ) {
    throw new TypeError(
      'manure management plan filing history is inconsistent',
    );
  }
}

export function assertManureStorageMassConservation(state: FarmState): void {
  const storage = state.extendedSystems?.manureStorage;
  if (storage === undefined) return;
  for (const facility of storage.facilities) {
    if (
      !Number.isFinite(facility.capacityKg) ||
      facility.capacityKg < 1 ||
      !Number.isFinite(facility.levelKg) ||
      facility.levelKg < 0 ||
      !Number.isFinite(facility.conditionPct) ||
      facility.conditionPct < 0 ||
      facility.conditionPct > 100
    ) {
      throw new TypeError('manure storage facility is invalid');
    }
  }
  const ledger = storage.massLedger;
  if (ledger === undefined) {
    if (storage.facilities.length > 0) {
      throw new TypeError('manure storage mass ledger is missing');
    }
    return;
  }
  const expected =
    ledger.filledKg -
    ledger.appliedKg -
    ledger.hauledKg -
    ledger.windrowFeedKg -
    ledger.clampLossKg;
  const actual = storage.facilities.reduce(
    (sum, facility) => sum + facility.levelKg,
    0,
  );
  if (
    !Number.isFinite(expected) ||
    !Number.isFinite(actual) ||
    Math.abs(actual - expected) > 1e-9
  ) {
    throw new TypeError('manure storage mass is not conserved');
  }
  if (
    storage.facilities.length > MAX_MANURE_FACILITIES ||
    storage.windrows.length > MAX_COMPOST_WINDROWS ||
    storage.hauls.length > MAX_MANURE_HAULS * (state.clock.yearIndex + 1)
  ) {
    throw new TypeError('manure storage collections exceed their caps');
  }
  const windrowFeedKg = storage.windrows.reduce(
    (sum, windrow) => sum + windrow.feedstockKg,
    0,
  );
  if (
    !Number.isFinite(windrowFeedKg) ||
    windrowFeedKg > ledger.windrowFeedKg + 1
  ) {
    throw new TypeError('manure windrow feedstock is not reconciled');
  }
}
