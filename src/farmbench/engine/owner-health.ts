/**
 * Authoritative owner-availability decision for work and off-farm income.
 * Purpose: one predicate decides whether the operator is fit, so the finance
 * ancillary gate and the labor Night passes cannot disagree about the same
 * state. Owner: engine/owner-health. Sync: every lifecycle status and the
 * owner-injury seam must be handled here; a healthy active owner stays
 * available, while genuine illness, injury, retirement and death block work.
 */
import type { OwnerLifecycleState } from './owner-lifecycle.ts';
import type { FarmState } from './state/types.ts';
import type { OwnerInjurySeam } from './wellbeing-system.ts';

// @lat: [[community-welfare#Owner wellbeing]]
/**
 * True when the owner can still perform work.
 * Purpose: distinguishes a healthy operator from genuinely unavailable ones.
 * Owner: engine/owner-health. Sync: a cleared illness (`illnessDaysRemaining`
 * at zero) or a convalescent injury with no recovery days left is available;
 * absent seams are available.
 */
export function isOwnerAvailableForWork(
  injury: OwnerInjurySeam | undefined,
  lifecycle: OwnerLifecycleState | undefined,
): boolean {
  if (lifecycle?.status === 'retired' || lifecycle?.status === 'deceased') {
    return false;
  }
  if (
    lifecycle?.status === 'ill' &&
    (lifecycle.illnessDaysRemaining ?? 1) > 0
  ) {
    return false;
  }
  if (injury?.unavailable === true && (injury.recoveryDaysRemaining ?? 1) > 0) {
    return false;
  }
  return true;
}

/** Availability decision derived from a whole farm state. */
export function ownerAvailableFromState(state: FarmState): boolean {
  return isOwnerAvailableForWork(
    state.extendedSystems?.ownerInjury,
    state.extendedSystems?.ownerLifecycle,
  );
}
