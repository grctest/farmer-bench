import type { SimClock } from './clock.ts';
import { sprayEfficacyMultiplier } from './sprayer-hygiene.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[crop-operations#Crop operations#Field spray efficacy and over-application]]
export function sprayEfficacyForField(
  state: FarmState,
  fieldId: string,
  completedClock: SimClock,
): number {
  const recentSpray = state.workOrders.findLast(
    (order) =>
      order.fieldId === fieldId &&
      order.operation === 'spray' &&
      order.status === 'complete' &&
      order.effectData?.kind === 'spray_field',
  );
  const productId =
    recentSpray?.effectData?.kind === 'spray_field'
      ? recentSpray.effectData.productId
      : undefined;
  if (productId === undefined) return 1;
  const applyingMachineId =
    recentSpray?.effectData?.kind === 'spray_field'
      ? (recentSpray.effectData.sprayerMachineId ??
        recentSpray.configuredAttachmentId ??
        recentSpray.machineId ??
        undefined)
      : undefined;
  const base = sprayEfficacyMultiplier(
    state,
    productId,
    fieldId,
    completedClock,
    applyingMachineId ?? undefined,
  );
  if (recentSpray?.effectData?.kind !== 'spray_field') return base;
  const overapplyPct = recentSpray.effectData.overapplyPct ?? 0;
  const overlapPct = recentSpray.effectData.overlapPct ?? 0;
  const haircut = Math.min(0.5, Math.max(0, overapplyPct + overlapPct));
  // A rained-off pass deposits less product on the canopy: the completion
  // stamp records the wash-off share, and the pest-quality reset must honour
  // it instead of treating a weather-washed spray as fully effective.
  const washoffRaw = recentSpray.effectData.washoffFactor;
  const washoffFactor =
    typeof washoffRaw === 'number' && Number.isFinite(washoffRaw)
      ? Math.max(0, Math.min(1, washoffRaw))
      : 0;
  return base * (1 - haircut) * (1 - washoffFactor);
}
