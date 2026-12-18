# Stage 5 — Interaction with the enterprise (`lime`)

**Result: fully functional.** Evidence class: **source-verified**. No runtime probe.

## Gate table

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | pH and lime state are persisted on `FieldState`; clients read them through `get_field_status`, `get_soil_report`, `get_observation`. |
| Reachable | pass | Any limed field's soil feeds the agronomy and harvest systems on the normal tick; no hidden prerequisite. |
| Executed | pass | `agronomy.ts` folds `phQualityFactor(cropNutrients.soil.ph)` into daily `nutrientQuality`; `nutrient-demand.ts` uses it for uptake. |
| Effective | pass | `phQualityFactor` returns 1 in `[6,7]` and down to 0.7 at pH 5/8; staleness adds a separate 0.97 grading drag at harvest. |
| Observable/recoverable | pass | Both the daily quality channel and the harvest grading factor are state-derived; observations use the same helpers. |
| Settled/durable | pass | Persisted `field.soil.ph` and `field.lime` survive ticks/years; harvest valuation reads them after settlement. |
| Repeatable/economical | pass (technical) | Second applications and split passes consume state consistently; economics not probed. |

## Evidence matrix

| Material claim | Source symbol | Evidence class | Verdict |
|---|---|---|---|
| pH effect reaches crop growth | `engine/agronomy.ts:2017-2019` `nutrientQuality = cropNutrients.nutrientQuality * phQualityFactor(cropNutrients.soil.ph)` | source-verified | confirmed |
| pH effect reaches nutrient uptake | `engine/nutrient-demand.ts:772` `phQuality: phQualityFactor(input.soilPh)` | source-verified | confirmed |
| Harvest settlement consumes persisted lime truth | `engine/crop-completion-harvest.ts:917-946` computes `soilGradingQualityFactor` with `limeStaleStatus` from `field.lime` + latest soil test | source-verified | confirmed |
| Observation uses the same grading helpers | `engine/observe-views.ts:3175-3190` calls `soilGradingQualityFactor` with `limeStaleStatus` | source-verified | confirmed |
| Dependent reads do not trust caller labels | `createLimeWorkOrder` builds effect from catalog product + validated rate; `applyLimeWorkOrder` reads `order.effectData` persisted on the work order, not an argument at settlement | source-verified | confirmed |
| Soil class ceiling is independent of lime | `soil-grading.ts#soilClassYieldMultiplier` separate from `phQualityFactor`; `lat.md/enterprise-economics.md:55` | source-verified (doc) | consistent |
| NAV includes soil quality and inventory once | `scoring.ts#environmentalQualityBreakdown` (`soilQualityCents`), `#collectRawSums:771-775` | source-verified | confirmed |

## Complete trace

- **Public tool/action & schema:** no lime-specific mutation tool at this stage; the
  effect is reached through the persisted `FieldState` after `apply_lime` and `till`.
  Reads: `get_field_status`, `get_soil_report`, `get_observation` (observe domain,
  `phase '*'`).
- **Registration / availability:** agronomy/livestock/markets/finance/scoring/
  observation systems are fixed slots in `tick.ts#CANONICAL_SYSTEM_ORDER:26-43`;
  `runTick` enforces the exact set and order (`:83-120`).
- **Handler:** n/a (system pipeline, not a tool handler).
- **Engine mutation:** `agronomy` writes daily quality product; `crop-completion-harvest`
  writes harvest grade/valuation; `finance` writes cash/ledger.
- **Scheduler/Night caller:** `engine/systems.ts` assembly → `runTick`; lime work orders
  settle in `crop-completion.ts#applyCropWorkOrderCompletion`.
- **Persisted state & invariants:** `field.soil.ph`, `field.lime`, `field.soilTests`;
  invariants in `state/invariants.ts` and `invariants-foundation.ts` (Stage 3).
- **Observation/alert:** `observe.ts#FieldObservation` (lime status + staleness +
  advisory), `observe-alerts.ts#fieldDecisionProjection`.
- **Ledger/NAV settlement:** lime purchase cash → prepaid → inventory → fertilizer
  expense; `scoring.ts#scoreFarmRun` reports holding/forced NAV; no duplicate posting.
- **Evidence class:** source-verified; no runtime probe, so the *magnitude* of the
  enterprise gain is not claimed.

## Notes / open items

- At the canonical opening pH 6.5 (`engine/scenario.ts:109`), `phQualityFactor` is
  already 1; fresh lime has no immediate pH-sufficiency headroom there. Seasonal
  acidification (`soil.ts#acidificationPhDelta` via `crop-operations.ts`) can create
  headroom later, but that response was not re-probed (Stage 8 / L-6).
