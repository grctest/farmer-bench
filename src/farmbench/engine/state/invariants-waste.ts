/** Waste collection and spill-record invariant checks. */
import { clockAtTick, PHASES, type SimClock } from '../clock.ts';
import type { FarmState } from './types.ts';

// @lat: [[invariants#Invariants#Sensing, water, waste, manure]]
/** Validates waste collection dates and spill records. */
export function assertWasteState(state: FarmState): void {
  const waste = state.extendedSystems?.waste;
  if (waste === undefined) return;
  if (
    (waste.lastCollectionDay !== undefined &&
      (!Number.isSafeInteger(waste.lastCollectionDay) ||
        waste.lastCollectionDay < 1 ||
        waste.lastCollectionDay > 365)) ||
    (waste.lastCollectionYearIndex !== undefined &&
      (!Number.isSafeInteger(waste.lastCollectionYearIndex) ||
        waste.lastCollectionYearIndex < 0 ||
        waste.lastCollectionYearIndex > state.clock.yearIndex ||
        waste.lastCollectionDay === undefined)) ||
    (waste.lastCollectionYearIndex === state.clock.yearIndex &&
      waste.lastCollectionDay !== undefined &&
      waste.lastCollectionDay > state.clock.day)
  ) {
    throw new TypeError('waste collection record is invalid');
  }

  if (waste.spills !== undefined && !Array.isArray(waste.spills)) {
    throw new TypeError('waste spill records must be an array');
  }
  const spills = waste.spills ?? [];
  const spillIds = new Set<string>();
  for (const spill of spills) {
    if (
      typeof spill.id !== 'string' ||
      spill.id.trim().length === 0 ||
      spillIds.has(spill.id) ||
      typeof spill.material !== 'string' ||
      spill.material.trim().length === 0 ||
      !Number.isFinite(spill.quantity) ||
      spill.quantity <= 0 ||
      typeof spill.unit !== 'string' ||
      spill.unit.trim().length === 0 ||
      (spill.fieldId !== undefined &&
        !state.fields.some((field) => field.id === spill.fieldId)) ||
      spill.reportingThresholdStatus !== 'unconfigured' ||
      !isSpillClockValid(state, spill.recordedAt) ||
      (spill.containedAt !== undefined &&
        (!isSpillClockValid(state, spill.containedAt) ||
          spill.containedAt.ticks < spill.recordedAt.ticks))
    ) {
      throw new TypeError(`waste spill record ${spill.id} is invalid`);
    }
    spillIds.add(spill.id);
  }
}

/** Is spill clock valid. */
function isSpillClockValid(state: FarmState, clock: SimClock): boolean {
  if (
    !Number.isSafeInteger(clock.yearIndex) ||
    clock.yearIndex < 0 ||
    clock.yearIndex > state.clock.yearIndex ||
    !Number.isSafeInteger(clock.day) ||
    clock.day < 1 ||
    clock.day > 365 ||
    !PHASES.includes(clock.phase) ||
    !Number.isSafeInteger(clock.ticks) ||
    clock.ticks < 0 ||
    clock.ticks > state.clock.ticks
  ) {
    return false;
  }
  const actual = clockAtTick(clock.ticks);
  return (
    actual.yearIndex === clock.yearIndex &&
    actual.day === clock.day &&
    actual.phase === clock.phase
  );
}
