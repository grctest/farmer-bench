# Stage 4 — Manure and buffers

Question: does `applyManureToZones` follow the same partial-coverage rule, and does `bufferMaskBlocked` keep setbacks from being spread?

## What works

- **source-verified** `applyManureToZones` (spatial-nutrients-spray-health.ts:1003-1130) uses the
  same `coverageCappedRate` on mass (:1031), maps only target zones (:1080-1096), and scales the
  N/P/K credit by `efficacyFactor` = setback × timing × winter-ban (:1060-1061).
- **source-verified** `manureSetbackCheck` reports `breach` and an `efficacyFactor`, returned as
  `setbackBreach` (:1118-1123) and persisted by the callers (`grazing.ts:772,888`;
  `manure.ts:674`).

## Gaps

- **Setbacks are advisory, not blocking.** A breached setback still deposits manure (at reduced
  efficacy); the callers record `setbackBreach: true` but do not refuse. The only hard block is
  elsewhere (irrigation gates: `field-work-irrigation-gates.ts:133`).
- **`bufferMaskBlocked` has no live caller.** It is exported at :991 and only referenced by
  `tests/unit/engine/spatial-nutrients-spray-health.test.ts:334-336`; it also returns `false`
  (no block) when the distance is unknown (:996-997), i.e. it fails open.

## Fix

- Call `bufferMaskBlocked` in the manure/spray zone path with a state-derived distance and refuse (domain error) on a breach; make an unknown distance a validation error rather than a silent pass.
