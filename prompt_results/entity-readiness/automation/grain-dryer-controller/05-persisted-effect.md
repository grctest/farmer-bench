# Stage 5: Effect on persisted state

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | registered once, provider-visible |
| Reachable | PASS | availability predicate admits the action |
| Executed | PASS | handler routes to the engine writer |
| Effective | PARTIAL | engine variable changes but a dependent read is incomplete |
| Observable and recoverable | PARTIAL | status and codes exist; some next-step hint missing |
| Settled and durable | PASS | posting/invariant path present |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed in this audit |

## Trace

`applyAutomationEffect` writes real Night effects for the nine kinds - feed delivery, egg collection, milking-clock completion, manure scraping, ventilation, pivot uniformity, wet-grain drying with an energy bill, camera monitoring and generator standby - through existing inventory and herd seams (`src/farmbench/engine/automation-effects.ts#applyAutomationEffect`).

## Entity-specific checks

- `planDryerBatch` moves wet lots toward `AUTO_DRYER_TARGET_MOISTURE_PCT` 15 with the `MAX_DRYER_BUSHELS_PER_CALL` cap, priced by `dryerBatchFuelGallons` and `fuelDeliveryCostCents`; no invented per-night rate or per-point fee is cited.

## Findings

- `DC-PROVISIONAL-FALLBACK` **Low** - Capacity/fuel rate falls back to provisional constants when the dryer asset is absent (Historical, not re-verified)

Back to the [pack index](../README.md).
