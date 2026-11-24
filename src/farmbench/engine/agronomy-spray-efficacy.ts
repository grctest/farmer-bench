import type { SimClock } from './clock.ts';
import { sprayEfficacyMultiplier } from './sprayer-hygiene.ts';
import type { FarmState } from './state/types.ts';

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
  return sprayEfficacyMultiplier(state, productId, fieldId, completedClock);
}
