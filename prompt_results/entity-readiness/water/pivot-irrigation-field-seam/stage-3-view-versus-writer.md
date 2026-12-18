# Stage 3 — View versus writer (pivot seam)

Verdict: **Fully functional** [source-verified]. The budget view is a pure advisory reader; `applyIrrigateCompletion` is the single field-water writer for irrigation.

Claim under test: `fieldWaterBudgetView` only reports limit, used and last event; only `applyIrrigateCompletion` may write field water.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | Pass | `get_field_status` (`tools/registry/observability.ts:498-502`, domain `observe`, phase `*`, read-only) projects `fieldWaterBudget: fieldWaterBudgetView(state, field)` at line 635. `get_water_status` (`water.ts:117`) is the dedicated status tool. Both are provider-visible and available in every phase. |
| Reachable | Pass | No prerequisite or hidden state: the view reads `state.water` defensively (`?? []`) and returns neutral values when no right/well exists (`water-rights.ts:2177-2223`). |
| Executed | Pass | `fieldWaterBudgetView` is a synchronous pure function; no dispatcher mutation path reaches it. `isReadOnlyTool` keeps it out of mutation validation and dry-run wrapping. |
| Effective | Pass | The view publishes only `rightsMl`, `usedMl`, `remainingMl`, `wellCapacityLpm`, `droughtAdjustedWellCapacityLpm`, `droughtSeverity`, optional `lastIrrigationDay`/`lastIrrigationYearIndex`, `windowAdvice`, `winterisation`, `waterPriorityAdvisory` (`water-rights.ts:2113-2129, 2224-2256`). It never writes state, posts cash or consumes the right. |
| Observable / recoverable | Pass | Notices and enabling tools come from the writer, not the view; the view is safe to open in any phase without side effects (SF-03 drift corrected). |
| Settled / durable | Pass | The view mirrors persisted `water.rights`, `water.wells` and `water.irrigationEvents`; it does not create a second source of truth. |
| Repeatable / economical | Pass (technical) | Repeated reads are byte-identical for a given state. Economics not probed. |

## Writer trace (single-writer rule)

- **Sole irrigation writer:** `applyIrrigateCompletion` (`water-rights.ts:1726-2090`) mutates `field.soil.waterMm` (1992), `right.usedMl` (1933-1937), `water.irrigationEvents` / `lastIrrigationDay` / `lastIrrigationYearIndex` (1948-1956), per-zone `soilWaterMm` (1961-1987), notices, and the `utilities`/`cash` ledger pair (2073-2089).
- **Caller chain:** `scheduler/index.ts:2689` → `applyCropWorkOrderCompletion` (`crop-completion.ts:1738`) → `case 'irrigate_field'` (`crop-completion.ts:1769-1770`) → `applyIrrigateCompletion`.
- **No competing writer:** a repository-wide search for `applyIrrigateCompletion` finds its definition plus the crop-completion dispatcher only; no other tool writes the irrigation `usedMl`/event seam. Rainfall/ET writes to soil water are Night weather, not irrigation, and do not touch `water.rights`.
- **View isolation:** `fieldWaterBudgetView` has exactly two call sites — its definition and `observability.ts:635`. `ensureFieldWater` is called by the view only through `waterPriorityAdvisory`/`droughtSeverityForState` (read-only), never to persist.

## Complete trace summary

- **Public tool / action / schema:** `get_field_status` (identity/filter args only, read-only) and `get_water_status` (fieldId).
- **Registration / availability:** `observabilityToolEntries`, `waterToolEntries`; phase `*` for the status views.
- **Handler:** `observability.ts:635` → `fieldWaterBudgetView`.
- **Engine mutation:** none from the view; writer = `applyIrrigateCompletion`.
- **Scheduler / Night caller:** writer reached from the scheduler completion pass only.
- **Persisted state / invariants:** `water.rights[].usedMl`, `water.irrigationEvents[]`, `field.soil.waterMm`, `field.vriSettlement`, ledger — all written once per completed pass.
- **Observation / alert:** `fieldWaterBudget` on status rows; `waterService` advisory block for gate refusals; notices from the writer for clamp/over-application/clogged/caller-input.
- **Ledger / NAV settlement:** energy cost debited to `utilities`, credited from `cash` in the writer; no ledger effect from the view.
- **Exact source symbols:** `src/farmbench/engine/water-rights.ts#fieldWaterBudgetView`, `#FieldWaterBudgetView`, `#applyIrrigateCompletion`; `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`.
- **Evidence class:** source-verified (no runtime probe).

## Stage note

SF-03 from the prior audit is resolved in current source: the budget view is a live advisory reader attached to `get_field_status`, not a drifting writer or a stale projection. The view/writer boundary holds.
