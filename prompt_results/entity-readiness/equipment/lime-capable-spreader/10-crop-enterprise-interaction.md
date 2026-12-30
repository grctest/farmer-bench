# Stage 10 — Interaction with the crop and enterprise served

**Status: Partially functional (source-verified).** The lime application really
moves persisted soil pH and consumes inventory once; pH feeds `phQualityFactor`
into crop nutrient uptake/quality; stale-lime drag is persisted and published.
The "already sufficient" and "stale lime" cases are advisory only; they change
nothing until the yield settlement reads stale-lime drag or is bypassed by a
fresh retest.

## What actually happens

- Completion seam: `applyCropWorkOrderCompletion`
  (`src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, line
  1768) dispatches `lime_soil` to `applyLimeWorkOrder`
  (`src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder`).
- `applyLimeWorkOrder`:
  - consumes `tonsPerAcre × order.acres` from `t`-unit `lime` lots (throws if
    reserved inventory is short, so no half-application persists);
  - computes `treatedShare = order.acres / field.acres` and
    `appliedRate = tonsPerAcre × treatedShare`;
  - for `incorporationPlanned === false` applies only `appliedRate × 0.3` (surface
    pass) via `applyLime`; otherwise full credit;
  - posts `fertilizer` debit / `inventory` credit for the consumed value once;
  - writes `field.soil.ph` and `field.lime` (`status` =
    `applied_pending_incorporation` or `incorporated`, `appliedYearIndex`,
    `appliedDay`, optional `spreaderId`).
- `applyLime` (`src/farmbench/engine/soil.ts#applyLime`) moves pH toward
  `LIME_NEUTRAL_PH = 6.8` by `shift = min(1, tonsPerAcre / 2)`.
- `phQualityFactor` (`src/farmbench/engine/soil.ts#phQualityFactor`) is 1 inside
  `PH_OPTIMAL_BAND = [6, 7]`, falling to 0.7 at pH 5 or 8; it is consumed by
  `nutrient-demand.ts` (`nutrientUptakeProfile`) and `agronomy.ts` for
  `phQuality`, so it changes the crop's uptake/quality decision path.
- Staleness: `limeStaleStatus` (`src/farmbench/engine/soil-grading.ts#limeStaleStatus`)
  marks a record stale past `LIME_STALE_DAYS_WITHIN_HORIZON` with no later soil
  test; `limeStalenessYieldFactor` (0.97) feeds
  `soilGradingQualityFactor` at harvest (`crop-completion-harvest.ts` reads
  `limeStaleStatus`). A fresh retest clears the drag. So stale lime is
  consequential, but a new application is not required to clear it.
- Observation: `buildObservation` → `fieldDecisionProjection` publishes `ph`,
  `limeStale`, `limeAdvice` (status, rate, expected pH step) and nutrient
  sufficiency with `phQuality`.

## What is not consequential

- Spreading on an already-sufficient field (pH in `[6, 7)`) books and spends
  lime with only a warning; the pH may even move toward 6.8. Only pH ≥ 7 is
  refused (`LIME_AGRONOMIC_WINDOW_CLOSED`). `LIME_SUFFICIENCY_PH_MIN` is used
  only as a warning threshold (F03/F06).
- Stale lime is disclosed in the booking warnings but does not block or price
  the pass; clearing it costs nothing beyond the delivery (`limeStaleStatus`
  already reports stale on the observation).
- The lime order does not require `trafficable` at booking; it is a field
  operation subject to the work-window/trafficability gate at dispatch when
  activated (see Stage 4).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `apply_lime`; `get_soil_status`/`get_field_status`; `get_observation` | source-verified |
| Reachable | completion via scheduler; lime-lot inventory prerequisite; `ph < 7` | source-verified |
| Executed | `applyCropWorkOrderCompletion` → `applyLimeWorkOrder` → `applyLime` | source-verified |
| Effective | persisted `field.soil.ph`; `phQualityFactor` reaches `nutrientUptakeProfile` and `agronomy`; stale drag reaches `soilGradingQualityFactor` | source-verified |
| Observable | `limeAdvice`, `limeStale`, `expectedPhDelta`, `warnings` | source-verified |
| Settled | pH and `field.lime` persist; chemical ledger post once | source-verified |
| Repeatable | pH is stored state read by the next season | source-verified |

## Trace

- Scheduler complete → `applyCropWorkOrderCompletion` → `applyLimeWorkOrder`
  (`crop-operations.ts`) → `applyLime` (`soil.ts`) → `phQualityFactor`
  (`soil.ts`) → `nutrientUptakeProfile` (`nutrient-demand.ts`) → agronomy /
  harvest settlement.
- `limeStaleStatus` read by `observe-views.ts`, `observe-alerts.ts`
  (`fieldDecisionProjection`) and `crop-completion-harvest.ts`.
- Persistence: `state.fields[*].soil.ph`, `state.fields[*].lime`,
  `state.inventory`, `state.ledger`.
