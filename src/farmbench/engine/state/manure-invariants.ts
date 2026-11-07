/** Validates retained manure-application records. */
import { clockAtTick, PHASES, type SimClock } from '../clock.ts';
import type { ManureApplicationRecord } from './types.ts';

const APPLICATION_METHODS = new Set([
  'immediate_incorporation',
  'incorporated_within_1_to_4_days',
  'surface_broadcast',
]);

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
