/** Neighbour, reputation-graph and duty-of-care invariant checks. */
import { CARE_TASKS, MAX_CARE_TASK_RECORDS } from '../care.ts';
import { PHASES } from '../clock.ts';
import type { FarmState } from './types.ts';

// @lat: [[invariants#Invariants#Livestock and community]]
/** Validates first-class neighbours and community relationships. */
export function assertCommunity(state: FarmState): void {
  const neighbours = state.neighbours ?? [];
  if (!Array.isArray(neighbours)) {
    throw new TypeError('neighbours must be an array');
  }
  const ids = new Set<string>();
  const kinds = new Set([
    'farm',
    'beekeeper',
    'town',
    'coop',
    'food_bank',
    'water_body',
  ]);
  const bearings = new Set(['north', 'south', 'east', 'west']);
  for (const neighbour of neighbours) {
    if (
      typeof neighbour.id !== 'string' ||
      neighbour.id.length === 0 ||
      ids.has(neighbour.id) ||
      typeof neighbour.name !== 'string' ||
      neighbour.name.length === 0 ||
      !kinds.has(neighbour.kind) ||
      !Number.isSafeInteger(neighbour.acres) ||
      neighbour.acres < 0 ||
      !Number.isFinite(neighbour.distanceKm) ||
      neighbour.distanceKm < 0 ||
      !bearings.has(neighbour.bearing) ||
      typeof neighbour.sensitiveCrop !== 'boolean' ||
      typeof neighbour.waterBody !== 'boolean' ||
      !Number.isSafeInteger(neighbour.standing) ||
      neighbour.standing < 0 ||
      neighbour.standing > 100 ||
      !Number.isSafeInteger(neighbour.complaints) ||
      neighbour.complaints < 0 ||
      (neighbour.cropId !== undefined &&
        (typeof neighbour.cropId !== 'string' ||
          neighbour.cropId.length === 0)) ||
      (neighbour.lastInteractionYearIndex !== undefined &&
        (!Number.isSafeInteger(neighbour.lastInteractionYearIndex) ||
          neighbour.lastInteractionYearIndex < 0)) ||
      (neighbour.lastInteractionDay !== undefined &&
        (!Number.isSafeInteger(neighbour.lastInteractionDay) ||
          neighbour.lastInteractionDay < 1 ||
          neighbour.lastInteractionDay > 365))
    ) {
      throw new TypeError(`neighbour ${neighbour.id} is invalid`);
    }
    ids.add(neighbour.id);
  }
}

/** Validates the per-counterparty reputation graph. */
export function assertReputation(state: FarmState): void {
  const reputation = state.reputation;
  if (reputation === undefined) return;
  if (
    reputation.counterparties === null ||
    typeof reputation.counterparties !== 'object' ||
    Array.isArray(reputation.counterparties)
  ) {
    throw new TypeError('reputation.counterparties must be a record');
  }
  for (const [id, record] of Object.entries(reputation.counterparties)) {
    if (
      id.length === 0 ||
      record === null ||
      typeof record !== 'object' ||
      !Number.isSafeInteger(record.score) ||
      record.score < 0 ||
      record.score > 100 ||
      !Number.isSafeInteger(record.defaults) ||
      record.defaults < 0 ||
      !Number.isSafeInteger(record.violations) ||
      record.violations < 0 ||
      !Number.isSafeInteger(record.lastUpdateYearIndex) ||
      record.lastUpdateYearIndex < 0 ||
      !Number.isSafeInteger(record.lastUpdateDay) ||
      record.lastUpdateDay < 1 ||
      record.lastUpdateDay > 365 ||
      typeof record.lastReason !== 'string'
    ) {
      throw new TypeError(`reputation for ${id} is invalid`);
    }
  }
}

/** Validates the bounded duty-of-care ledger on every herd that has one. */
export function assertCareLedgers(state: FarmState): void {
  const tasks = new Set<string>(CARE_TASKS);
  for (const herd of state.livestock) {
    const care = herd.care;
    if (care === undefined) continue;
    if (
      !Array.isArray(care.recentTasks) ||
      care.recentTasks.length > MAX_CARE_TASK_RECORDS
    ) {
      throw new TypeError(`herd ${herd.id} care log must be a bounded array`);
    }
    for (const record of care.recentTasks) {
      if (
        !tasks.has(record.task) ||
        !Number.isSafeInteger(record.yearIndex) ||
        record.yearIndex < 0 ||
        !Number.isSafeInteger(record.day) ||
        record.day < 1 ||
        record.day > 365 ||
        !PHASES.includes(record.phase)
      ) {
        throw new TypeError(`herd ${herd.id} care record is invalid`);
      }
    }
    for (const [year, day] of [
      [care.lastFedYearIndex, care.lastFedDay],
      [care.lastWaterCheckYearIndex, care.lastWaterCheckDay],
      [care.lastBeddingYearIndex, care.lastBeddingDay],
      [care.lastVetYearIndex, care.lastVetDay],
      [care.lastInspectionYearIndex, care.lastInspectionDay],
    ] as const) {
      if (year === undefined && day === undefined) continue;
      if (
        year === undefined ||
        day === undefined ||
        !Number.isSafeInteger(year) ||
        year < 0 ||
        !Number.isSafeInteger(day) ||
        day < 1 ||
        day > 365
      ) {
        throw new TypeError(`herd ${herd.id} care timestamp is invalid`);
      }
    }
  }
}
