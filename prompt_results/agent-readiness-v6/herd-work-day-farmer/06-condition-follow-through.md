# Stage 6 — Condition follow-through (`track_condition`, `get_welfare_report`, `manage_livestock action=inspect|reserves|feed`, `get_herd_status`)

**Stage verdict: Functional (source-only).** Weigh-seeded history and tick-derived condition flow into drift, welfare, growth/cull value, and bounded observations. All live callers of the named helpers exist; all claims are **source-verified**, runtime not re-probed.

## Evidence matrix

| Gate | Status | Exact source symbol | Evidence class | Notes |
| --- | --- | --- | --- | --- |
| Exposed | Pass | `src/farmbench/tools/registry/animal-care.ts#trackCondition`, `#getWelfareReport`; `src/farmbench/tools/livestock/livestock.ts#manage_livestock`; `src/farmbench/tools/registry/foundation.ts#herdStatus` | source-verified | `track_condition` `M/A/E`, `available: livestock>0`, `prerequisite:'livestock'`; `get_welfare_report` `*`. |
| Reachable | Pass | same | source-verified | Herd must exist (`UNKNOWN_HERD`); `mode` restricted to `start|stop`. |
| Executed | Pass | `src/farmbench/engine/livestock-depth.ts#nextBcsHistory`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (line 1718) | source-verified | Weigh and `track_condition` seed the buffer; Night tick appends only for tracked herds; history capped at 14. |
| Effective | Pass | `src/farmbench/engine/livestock.ts#updateLivestock` (conditionDrift at line 305); `src/farmbench/engine/livestock-tick-helpers.ts#bodyConditionScore` (line 313); `src/farmbench/engine/livestock-depth.ts#contractQualityGrade`; `src/farmbench/engine/livestock-health.ts#cohortStatus` | source-verified | Tick passes a computed `conditionScore` into `updateLivestock`, so `conditionDrift` is live even when the opening herd has no `conditionScore`; real `avgWeightKg` sets its `baseCondition`. |
| Observable and recoverable | Pass | `src/farmbench/tools/registry/animal-care.ts#getWelfareReport` (bcsTrend), `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`, `src/farmbench/engine/observe-views.ts#observationHerds` | source-verified | `bcsTrend`, `conditionScore`, `conditionDrift` inputs and `feedHazardLotNotice` are observable; `FEED_HAZARD_LOT` notice names the control. |
| Settled and durable | Pass | `src/farmbench/engine/state/invariants-livestock.ts` (condition/BCS bounds); `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | source-verified | `conditionScore∈[1,5]`; history bounded; no ledger effect from condition reads. |
| Repeatable and economical | Pass | `src/farmbench/engine/herd-work.ts#runWeighSession` | source-verified | `track_condition stop` clears history; a later weigh re-seeds; no cash mutation in follow-through. |

## Complete trace

**Public tool/action and exact schema (source-verified).** `track_condition(herdId, mode='start'|'stop')`; `get_welfare_report(herdId?)`; `get_herd_status(herd_id, detail, cursor, limit)` publishes `conditionScore` (when present), `bcsTrend` and drench/fridge subviews; `manage_livestock` inspect/reserves/feed actions read the same herd state.

**Registration and availability predicate (source-verified).** `track_condition` is registered at order 91.5 with `available: state.livestock.length>0` and `prerequisite:'livestock'`; `get_welfare_report` at order 91; `get_herd_status` via `foundationToolEntries` with declared closed schema.

**Handler (source-verified).** `track_condition mode=start` seeds `conditionScoreHistory` from `herd.conditionScore` or `[]`, returns `trend: bcsTrend(seeded)`; `mode=stop` strips the field. `get_welfare_report` returns `herdWelfare` plus `bcsTrend` when history exists.

**Engine mutation (source-verified).** `nextBcsHistory` (14-entry cap, night-only); `conditionDrift` (`src/farmbench/engine/livestock-reserves.ts#conditionDrift`) applies feed/water/health/thermal deltas and returns bounded score + health delta; `bodyConditionScore` maps live/target weight; `feedHazardTrigger` flags dangerous ingredients.

**Scheduler/Night caller (source-verified).** `advanceHerdForTick` calls `nextBcsHistory` at line 1718 and passes `conditionScore` into `tick.updateLivestock` at line 1613; `updateLivestock` calls `conditionDrift` at line 305 and persists the bounded result at line 338. `feedHazardLotNotice` calls `feedHazardTrigger` and is called by `advanceHerdForTick` at line 1474 (historical HW-04 verified resolved).

**Persisted state and invariants (source-verified).** `HerdState.conditionScore`, `conditionScoreHistory`, `tickConditionOffset`; `HerdWorkState.directChores` for chore counts. `assertHerdWorkState` validates direct-chore counts; `invariants-livestock.ts` validates condition/BCS ranges.

**Observation/alert (source-verified).** `herdDecisionProjection.nutrition.conditionScore`, `herdDecisionProjection.welfare`, `get_welfare_report.bcsTrend`, `herdStatus` condition block, `feedHazardLotNotice` → `FEED_HAZARD_LOT` notice.

**Ledger/NAV settlement (source-verified).** Condition drift changes production inputs (product units, mortality, health) consumed by `computeNav` via `livestockNavValueCents`/weaned-premium buckets; no direct ledger posting. `manage_livestock action=feed` may post inventory/expense entries via its own handler (out of muster scope).

**Exact source symbols (source-verified).** `bodyConditionScore`, `bcsTrend`, `nextBcsHistory`, `feedHazardTrigger`, `feedHazardLotNotice`, `conditionDrift`, `conditionScoreFromHealth`, `updateLivestock`, `advanceHerdForTick`, `herdDecisionProjection`, `herdWelfare`.

**Helper-caller audit (source-verified).** No dead helper among the prompt-named four: `bodyConditionScore` → `livestock-tick-helpers.ts:313`; `bcsTrend` → `animal-care.ts:901,971` and `foundation.ts:491`; `feedHazardTrigger` → `livestock-depth.ts#feedHazardLotNotice` → `livestock-tick.ts:1474`; `conditionDrift` → `livestock.ts:305` via the live tick.

**Related findings.** None new. `namedDeadlines` omits herd-work sessions (HWM-07), but that is an orientation/deadline issue, not a condition mechanic.
