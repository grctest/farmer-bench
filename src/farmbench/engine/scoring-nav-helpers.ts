/**
 * NAV pricers for registered physical structures.
 *
 * Purpose: price condition-carrying infrastructure, manure storage and retained
 * compliance filings once and reuse the same buckets in every NAV assembly.
 * Owner: scoring. Sync: registration bases are owned by infrastructure-assets
 * and manure-storage; an absent seam is exactly neutral so opening baselines
 * stay unchanged.
 */
import { infrastructureRegistrationCostCents } from './infrastructure-assets.ts';
import { manureFacilityRegistrationCostCents } from './manure-storage.ts';
import type { FarmState } from './state/types.ts';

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

// @lat: [[scoring#NAV and outcomes#Optional NAV buckets and settlement posting]]
/**
 * Book value of registered infrastructure assets: published registration cost
 * scaled by persisted condition, with a failed asset carrying one repair-cost
 * write-down. Purpose: registration is no longer a sunk cash outflow and a
 * night failure moves NAV exactly once. Owner: scoring; Sync: basis comes from
 * infrastructure-assets, condition/failure stamps from the asset itself; an
 * absent seam is exactly neutral so opening baselines are unchanged.
 */
export function infrastructureAssetNavValueCents(state: FarmState): number {
  return (state.extendedSystems?.infrastructure?.assets ?? []).reduce(
    (total, asset) => {
      const basis = infrastructureRegistrationCostCents(asset.kind);
      const condition = bounded(asset.conditionPct, 0, 100, 100) / 100;
      const writeDown = asset.failed === true ? asset.repairCostCents : 0;
      return (
        total +
        Math.max(0, Math.round(basis * condition) - Math.round(writeDown))
      );
    },
    0,
  );
}

/**
 * Condition-priced residual of registered manure storage facilities.
 *
 * Purpose: a pit, lagoon or stockpile is priced at its published registration
 * cost and derated by condition, the same way infrastructure is carried inside
 * the structures bucket. Owner: scoring. Sync: the cost table is owned by
 * manure-storage; absence of the seam contributes exactly zero.
 */
export function manureFacilityNavValueCents(state: FarmState): number {
  return (state.extendedSystems?.manureStorage?.facilities ?? []).reduce(
    (total, facility) => {
      const cost = manureFacilityRegistrationCostCents(
        facility.kind,
        facility.capacityKg,
      );
      const condition = Math.max(0, Math.min(100, facility.conditionPct));
      return total + Math.round((cost * condition) / 100);
    },
    0,
  );
}

/**
 * Compliance filing-fee exposure retained for the published record window.
 *
 * Purpose: the manure-plan filing fee remains an auditable compliance line
 * while its records are retained; once `recordsRetainedThroughYearIndex` has
 * passed, the exposure is no longer carried. Owner: scoring. Sync: the
 * retention stamp is written by the MMP filing handler and validated by the
 * manure state invariants.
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
