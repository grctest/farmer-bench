# Stage 6 — Condition follow-through (herd-work day)

**Stage verdict:** Partially functional.

**Scope:** `track_condition mode=start|stop`, `get_welfare_report`, `manage_livestock inspect/reserves/feed`, `get_herd_status` after a session; `bodyConditionScore`, `bcsTrend`, `conditionDrift`, `feedHazardTrigger` callers, bounded history, and whether real weight/condition reaches welfare/growth/sale value.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` (`track_condition`), `src/farmbench/tools/registry/foundation.ts`, `src/farmbench/tools/livestock/livestock.ts` | source-verified | M/A/E and `*`. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` (`mode`, `conditionScore`) | source-verified | Keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes to handlers. |
| Handler | `src/farmbench/tools/registry/animal-care.ts` (544,586–614), `src/farmbench/tools/registry/foundation.ts` (288) | source-verified | `bcsTrend` published. |
| Engine mutation | `src/farmbench/engine/livestock-depth.ts#bodyConditionScore`, `#bcsTrend`, `#feedHazardTrigger` (83), `src/farmbench/engine/livestock-reserves.ts#conditionDrift`, `src/farmbench/engine/livestock-tick-helpers.ts` (278) | source-verified | BCS has production callers; `feedHazardTrigger` does not. |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | source-verified | Condition drift/gain settle Nightly. |
| Persisted state / invariants | `src/farmbench/engine/state/realism-contracts.ts` (106) | source-verified | `bodyConditionScore` bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` (1377–1383) | source-verified | `conditionScore` published. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/livestock.ts` | source-verified | Weight/condition affect value. |

## Positive path

`bodyConditionScore` is consumed by `livestock-tick-helpers.ts:278` and `bcsTrend` by `animal-care.ts:544,614` and `foundation.ts:288`; `runWeighSession` seeds BCS history, and `conditionDrift` feeds the Night tick, so real weight/condition changes reach welfare, growth and sale value.

## Negative / guard path

`feedHazardTrigger` (livestock-depth.ts:83) is an exported helper with no production caller: the advertised feed-hazard trigger from condition/feed does not itself change state or raise a notice. `bodyConditionScore`/`bcsTrend` are wired; only `feedHazardTrigger` is advisory-only.

## Findings

- HW-03 (Low): `feedHazardTrigger` advisory-only — [findings-and-fixes.md](findings-and-fixes.md).
