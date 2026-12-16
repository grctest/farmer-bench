// @lat: [[core-primitives#Core primitives#Numerics, errors, and fallbacks]]
import type { UnknownRecord } from 'type-fest';

/** Narrows an unknown value to a non-null, non-array object record. */
export function isRecord(value: unknown): value is UnknownRecord {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
