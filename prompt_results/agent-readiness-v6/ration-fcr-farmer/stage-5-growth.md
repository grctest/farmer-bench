# Stage 5 — Growth (ration / FCR)

**Stage verdict:** Partially functional.

**Scope:** `manage_livestock action=growth_curve` vs persisted weight/condition/reserve changes after `advanceHerdForTick` and `advanceHerdDetail`; feed-for-gain, phase gain, heat and condition math reaching production or sale value.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` | source-verified | `growth_curve` read via `manage_livestock`. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#V3_HANDLER_ARG_KEYS` | source-verified | `growth_curve` action advertised in description. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Read + Night write paths distinct. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` (`growth_curve`) | source-verified | Read-only report. |
| Engine mutation | `src/farmbench/engine/calibrated-livestock.ts#feedForGainKg`, `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg` | source-verified | FCR/calibrated gain helpers. |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts#finalizeHerdTick` (384–404) | source-verified | `gainKg = feedGainKg * discipline.gainMultiplier` → `avgWeightKg`. |
| Persisted state / invariants | `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES`, `src/farmbench/engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES` | source-verified | Species keys diverge (RF-05). |
| Observation | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` (1383) | source-verified | `readyForMarket` from `cohortStatus`. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts` | source-verified | Weight affects cull/processor value via downstream sale paths. |

## Positive path

`finalizeHerdTick` computes `feedGainKg` from consumed feed and calibrated ratio, caps it by cohort growth potential and multiplies by `discipline.gainMultiplier` (livestock-tick.ts:390–404). Since `herdDiscipline` folds ration completeness, bunk, heat, switch and cold-wet penalties into that multiplier, feed efficiency changes persisted `avgWeightKg`.

## Negative / guard path

No cumulative feed/gain metric is published: `gainPerKgFeed`/`herdRationStatus` (livestock-ration.ts:1173,1185) have no live caller, `CAP_WEIGHT_KG` caps gain, and public helpers remain keyed on raw species ids (`swine`/`feedlot`) while calibrated tables use `swine_finish`/`beef_feedlot` (calibrated-livestock.ts:26–27,44–50).

## Findings

- RF-04 (Low): no FCR scoreboard — [findings-and-fixes.md](findings-and-fixes.md).
- RF-05 (Low): species-key divergence in public growth helpers — [findings-and-fixes.md](findings-and-fixes.md).
