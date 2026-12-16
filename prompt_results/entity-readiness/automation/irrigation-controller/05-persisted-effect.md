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

- Two distinct paths: `applyAutomationEffect('irrigation_controller')` calls `autoIrrigationTuning` (+2 uniformity points/night to tracked pivots, `AUTOMATION_NO_PIVOT` when none), while the `irrigation_timer` rule emits a `needs_activation` `irrigate_run` work order at `triggerPct ?? 40` and `amount ?? 6` mm. They are not the same effect.
- The `irrigation_timer` proposed order needs activation before it changes field water, so a proposal alone is not a delivered irrigation.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
