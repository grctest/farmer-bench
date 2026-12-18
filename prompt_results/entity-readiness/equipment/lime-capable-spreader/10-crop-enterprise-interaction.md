# Stage 10 — Interaction with the crop and enterprise served

**Stage verdict: Partially functional.** Evidence: source-verified. No runtime probe.

Spreading really moves persisted soil pH and lime freshness: work-order completion dispatches to `applyLimeWorkOrder`, which writes `field.soil.ph` through `applyLime` and stamps `field.lime`; `phQualityFactor` then changes the crop decision path; `buildObservation` reports pH, `limeStale` and an advisory `limeAdvice` at the engine's recommendation curve. The pH effect survives `runTick` into the next season because it is persisted soil state. Partial: stale lime and pH sufficiency are warnings rather than hard booking gates (LIME-02).

## Evidence matrix

| Gate | Verdict | Primary source symbol | Evidence class | Note |
|---|---|---|---|---|
| Exposed | Pass | `tools/registry/field-work.ts#apply_lime`; `get_observation`, `recommend_lime` | source-verified | Booking and advisory reads both public. |
| Reachable | Pass | `createLimeWorkOrder` pH ceiling (173–179); `observe-alerts.ts#fieldDecisionProjection` | source-verified | Recommendation and sufficiency status visible before booking. |
| Executed | Pass | `engine/scheduler/index.ts` completion (2689–2705), `crop-completion.ts#applyCropWorkOrderCompletion` (1763–1765) | source-verified | Completion handler called on real ticks; errors fail settlement safely. |
| Effective | Pass | `soil.ts#applyLime`, `#phQualityFactor`, `soil-grading.ts#soilGradingQualityFactor`, `#limeStalenessYieldFactor` | source-verified | pH → sufficiency factor → crop quality; stale lime keeps a 3% drag. |
| Observable/recoverable | Pass | `FieldObservation.ph`/`limeStale`/`limeAdvice` (1270–1289) | source-verified | `settlementInput: false`, `enablingTool: 'apply_lime'`. |
| Settled/durable | Pass | `applyLimeWorkOrder` soil + `field.lime` write; `runTick` carries state | source-verified | pH memory persists across days/years; re-test clears staleness stamp. |
| Repeatable/economical | Partial | LIME-02 | source-verified | Sufficient/stale fields remain bookable with warnings only. |

## Complete trace

- **Public tool/action + exact schema.** `apply_lime` (field_work, `lime`, `M/A/E`) books a priced `fertilize`/`lime_soil` order; `get_observation`/`get_field_status`/`recommend_lime` expose pH and the recommendation. `variable_rate_apply` with exact `lime` entries routes to `createLimeVraWorkOrders` (`enablingTool: 'apply_lime'`).
- **Registration and availability.** As Stage 1; `observability-variable-rate.ts#variableRateApply` order 16.6; `recommend_lime` in `w3-read-tools.ts#w3ReadToolEntries`.
- **Handler.** `createLimeWorkOrder` constructs `lime_soil` effect with `tonsPerAcre`, `hopperLoads`, `spreaderId`, `incorporationPlanned`, then binds/queues; `createOperationWorkOrder` pairs `fertilize` with `fertilize_soil`/`lime_soil` only (1151–1166).
- **Engine mutation.** `crop-operations.ts#applyLimeWorkOrder` (684–792) consumes inventory and writes `field.soil = applyLime(soil, appliedRate)` with `appliedRate = tonsPerAcre × (order.acres/field.acres)` and surface ×0.3, stamps `field.lime` (`applied_pending_incorporation`|`incorporated`), and posts the `fertilizer`/`inventory` ledger pair. `soil.ts#applyLime` (733–745) moves pH toward 6.8 by `min(1, rate/2)`; `#phQualityFactor` (754–763) returns 1 in [6,7] and falls to 0.7 at pH 5/8; `soil-grading.ts#limeStaleStatus` (432–494) with 274-day within-horizon window, `#limeStalenessYieldFactor` (497–499) 0.97 when stale, `#soilGradingQualityFactor` (523–548).
- **Scheduler/Night caller.** `scheduler/index.ts` calls `applyFieldOperationCompletion` (2616) and `applyCropWorkOrderCompletion` (2689) for completed orders; zoned D/E lime commits apply per zone via `crop-zone-commit.ts` (1369–1388); agronomy tick consumes persisted soil pH for crop development.
- **Persisted state and invariants.** `field.soil.ph`, `field.lime.status`, `field.lime.appliedYearIndex/Day`, `field.lime.spreaderId`, `field.soilTests[].availableAt`, `workOrders[].effectData`; `assertStateInvariants` post-invoke.
- **Observation/alert.** `observe.ts#FieldObservation` (1270–1289) publishes `ph`, `limeStale`, `limeAdvice` (status acidic/in-band/at-ceiling, `tonsPerAcre`, `totalTons`, `expectedPhDelta`, `basis: 'advisory-projection'`, `settlementInput: false`, `enablingTool: 'apply_lime'`); `observe-alerts.ts#fieldDecisionProjection` (3506–3539) derives the numbers from the same `limeRecommendationTonsPerAcre` and `applyLime` authorities.
- **Ledger/NAV settlement.** `fertilizer`/`inventory` posting at completion; pH gain is a soil-state effect consumed by settlement/quality, not a ledger account.
- **Exact source symbols.** `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (1738–1765); `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder`; `src/farmbench/engine/soil.ts#applyLime`, `#phQualityFactor`; `src/farmbench/engine/soil-grading.ts#limeStaleStatus`, `#soilGradingQualityFactor`, `#LIME_STALE_DAYS_WITHIN_HORIZON`; `src/farmbench/engine/observe.ts#FieldObservation`; `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`; `src/farmbench/engine/scheduler/index.ts` (2644–2706).
- **Evidence class.** source-verified.

## Findings / resolved

- **LIME-02** (Medium, open): sufficiency and stale lime are advisory warnings, not hard gates — see `findings-and-fixes.md`.
- **LM-DOC-STALE** (Low, open): doc/source stale-window mismatch — see `findings-and-fixes.md`.
- Resolved: pre-consumption pH disclosure and kit refusal — do not re-report.

Back to the [pack index](README.md).
