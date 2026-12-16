# Stage 2 — Resource derivation

Question: does `capacityResourcesForState` reflect the live state's real slots?

## What works

- **source-verified** `engine/scheduler/capacity.ts#capacityResourcesForState` derives crew,
  machines and trucks from `FarmState` (machinery fleet, employed labour, automation hours,
  onboarding factor, owner fatigue/sleep debt, overhead reserve), merging a caller-supplied
  `CapacityResources` rather than trusting it wholesale.
- **source-verified** live callers exist in production paths:
  `engine/scheduler/index.ts:676,2296` (scheduler tick), `engine/herd-work.ts:212`,
  `engine/observe-views.ts:2104,5304`, `runner/dispatcher.ts:429` and
  `tools/registry-work-order-activation.ts:153`.
- **source-verified** `phaseCapacity` validates the derived numbers (non-negative integers,
  fatigue in [0.5, 1], crew factor in [0, 1]) and throws `RangeError` otherwise
  (capacity.ts:457-482), so a bad derivation fails loudly.

## Gaps

- `DEFAULT_CAPACITY_RESOURCES` (`crew: 2, machines: 1, trucks: 1`, capacity.ts:62) is used as
  the merge base when no context is supplied; on a farm with zero machines the default cannot
  invent one because the state-derived machine count wins, but the crew floor
  `Math.max(effectiveResources.crew, 1 + employedCount)` in activation always credits the owner.

## Fix

None required; keep the owner floor but publish it in the capacity view so it is not implicit.
