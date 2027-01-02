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
 * Outstanding filing-fee exposure still carried inside the published record
 * window. A filing fee is paid in cash at filing time (`fileManureManagementPlan`
 * debits `professional_fees`), so only an unpaid filing is a remaining NAV
 * liability: counting the already-paid fee again would double-charge equity for
 * five retention years and stack one paid year on the next.
 */
export function complianceLiabilityNavValueCents(state: FarmState): number {
  const plan = state.extendedSystems?.compliance?.manureManagementPlan;
  const filings = plan?.filings ?? [];
  if (plan === undefined) return 0;
  const paidThrough = plan.lastAnnualFeePaidYearIndex;
  return filings.reduce((total, filing) => {
    if (filing.recordsRetainedThroughYearIndex < state.clock.yearIndex) {
      return total;
    }
    const paid =
      filing.kind === 'initial'
        ? plan.initialFeePaid
        : paidThrough !== undefined &&
          filing.coveredCropYearIndices.every(
            (yearIndex) => yearIndex <= paidThrough,
          );
    return paid ? total : total + Math.max(0, filing.feeCents);
  }, 0);
}
