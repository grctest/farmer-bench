/**
 * NAV pricers for registered physical structures: condition-carrying
 * infrastructure, manure storage and retained compliance filings, each priced once
 * and reused. An absent seam is exactly neutral so opening baselines stay unchanged.
 */
import {
  type InfrastructureAssetState,
  infrastructureRegistrationCostCents,
} from './infrastructure-assets.ts';
import { manureFacilityRegistrationCostCents } from './manure-storage.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[scoring#Scoring and benchmark#NAV and outcomes#Optional NAV buckets and settlement posting]]
/** Clamps a finite number into [min, max], else returns the fallback. */
export function bounded(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : fallback;
}

/**
 * Book value of one registered infrastructure asset: registration cost scaled
 * by condition, with a failed asset carrying one repair-cost write-down.
 */
export function infrastructureAssetNavCentsFor(
  asset: InfrastructureAssetState,
): number {
  const basis =
    asset.registrationCostCents ??
    infrastructureRegistrationCostCents(asset.kind);
  const condition = bounded(asset.conditionPct, 0, 100, 100) / 100;
  const writeDown = asset.failed === true ? asset.repairCostCents : 0;
  return Math.max(
    0,
    Math.round(basis * condition) - Math.round(writeDown ?? 0),
  );
}

/**
 * Book value of registered infrastructure: registration cost scaled by condition,
 * with a failed asset carrying one repair-cost write-down. Absent seam is neutral.
 */
export function infrastructureAssetNavValueCents(
  state: FarmState,
  excludeIds?: ReadonlySet<string>,
): number {
  return (state.extendedSystems?.infrastructure?.assets ?? []).reduce(
    (total, asset) => {
      if (excludeIds !== undefined && excludeIds.has(asset.id)) return total;
      return total + infrastructureAssetNavCentsFor(asset);
    },
    0,
  );
}

/**
 * Condition-priced residual of registered manure storage: registration cost
 * derated by condition, exactly as infrastructure is carried; absence contributes zero.
 */
export function manureFacilityNavValueCents(state: FarmState): number {
  return (state.extendedSystems?.manureStorage?.facilities ?? []).reduce(
    (total, facility) => {
      // One cost-basis authority: the registering tool stamps the actual
      // registration cost; legacy facilities fall back to the kind/capacity
      // rate so a re-priced catalog never mints NAV on an existing store.
      const cost =
        facility.registrationCostCents ??
        manureFacilityRegistrationCostCents(facility.kind, facility.capacityKg);
      const condition = Math.max(0, Math.min(100, facility.conditionPct));
      return total + Math.round((cost * condition) / 100);
    },
    0,
  );
}

/**
 * Compliance filing-fee exposure retained for the published record window; once the
 * retention stamp passes, the exposure is no longer carried.
 */
export function complianceLiabilityNavValueCents(state: FarmState): number {
  const filings =
    state.extendedSystems?.compliance?.manureManagementPlan?.filings ?? [];
  return filings.reduce(
    (total, filing) =>
      filing.recordsRetainedThroughYearIndex >= state.clock.yearIndex
        ? total + Math.max(0, filing.feeCents)
        : total,
    0,
  );
}
