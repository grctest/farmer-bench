# Stage 6 — Defaults

Question: are `DEFAULT_CAPACITY_RESOURCES` only a baseline overridden by live state?

## What works

- **source-verified** `DEFAULT_CAPACITY_RESOURCES` is `{ crew: 2, machines: 1, trucks: 1 }`
  (`capacity.ts:62-66`) and `capacityResourcesForState(state, resources)` derives crew, machines
  and trucks from the live fleet, employed labour, automation and wellbeing while merging the
  caller baseline (used at `scheduler/index.ts:676`, `dispatcher.ts:429`,
  `registry-work-order-activation.ts:153`).
- **source-verified** activation additionally floors crew at `1 + employedCount`
  (`registry-work-order-activation.ts:1006-1018`), so the owner is always a slot.

## Gaps

- Where no caller baseline is supplied (`herd-work.ts:212`, `observe-views.ts:2104,5304`), the
  hard-coded `crew: 2` baseline participates in the merge; the state-derived count wins for
  machines/trucks but the crew merge semantics are non-obvious.

## Fix

- Document the merge precedence in `capacityResourcesForState` and prefer a zero baseline
  (`{ crew: 0, machines: 0, trucks: 0 }`) for pure state derivation.
