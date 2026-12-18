# Stage 3 — Shared field and rotation

> **Audit config:** seed `1` (recorded, not executed); ruleset `realism_v1`; opening scenario `standard`; horizon 365 days / 1,460 ticks. Runtime **not re-probed**. Evidence: **source-verified** unless marked otherwise.

**Stage verdict: Fully functional.** Both blocks can write the shared field history, rotation acceptance is advisory (never refuses planting), a tight sunflower sequence is visible before planting, and duplicate history rows are guarded per crop-year. No double-application of a rotation penalty was found. No stage-specific finding.

## Evidence matrix

| Claim | Evidence class | Source symbol / location | Result |
| --- | --- | --- | --- |
| `record_crop_plan` registered once, field_work domain | source-verified | `tools/registry/field-work.ts:1803` | Pass |
| `recordCropPlan` persists a bounded plan and treats flower plans explicitly | source-verified | `engine/crop-plan.ts#recordCropPlan:287`, flower handling at `:161, 307`; `MAX_CROP_PLANS` bound | Pass |
| `withFieldHistory` writes a field-history row | source-verified | `engine/field-history.ts#withFieldHistory:24` | Pass |
| Final flower cut writes history once per crop-year (no twin row) | source-verified | `engine/crop-completion.ts:1616` calls `withFieldHistoryOncePerCropYear` (`engine/field-history.ts:92-98`); zoned cuts dedupe by `(cropId, yearIndex)` in `crop-zones.ts` | Pass |
| Oilseed harvest writes the same field-history series | source-verified | `engine/crop-completion-harvest.ts:391` calls `withFieldHistory(field, cropId, yearIndex, yieldPerAcre)` | Pass |
| `rotationAcceptance` never refuses planting; penalty floor 0.7 | source-verified | `engine/field-history.ts#rotationAcceptance:149-213` | Pass (agent free will preserved) |
| `yearsSinceHistoryCrop` exposes the gap | source-verified | `engine/field-history.ts#yearsSinceHistoryCrop:110` | Pass |
| `rotationDiversityIndex` no longer fabricates 1 for empty history | source-verified | `engine/field-history.ts#rotationDiversityIndex:214-...`; advisory consumer `rotationDiversityAdvisory` | Pass |
| Rotation quality factor is one clamp, not stacked twice | source-verified | `engine/crop-quality.ts#refinedRotationQualityFactor:108-110` (clamp 0.72-1.05); `ROTATION_INTERVAL_YEARS` sets 2 for sunflower, 1 for flower ids via host-group path (`:1666-1669`) | Pass |
| History invariants bound and reconcile | source-verified | `engine/state/invariants-extra.ts#assertHistoryAndGradedLots:2318`; hub `engine/state/invariants.ts:127` | Pass |
| Tight sunflower sequence visible before planting | source-verified | `get_fields`/`get_field_status` project history and rotation advisory (`observability.ts`, `observe-alerts.ts#fieldDecisionProjection`); `get_crop_plan` budget reads | Pass |

## Complete trace

- **Public tool / action and schema.** `record_crop_plan` (`tools/registry/field-work.ts:1803`), `plant_field` (`:291`), `get_field_status` (`tools/registry/observability.ts:498`). Schemas admit `fieldId`, `cropId`, `years`/budget keys through handler-key generation and described-word filtering (`registry.ts#fallbackInputSchema:435`).
- **Registration and availability predicate.** `TOOL_REGISTRY:844` → `availableToolsForState:1054`; field-work tools are phase `M/A/E` and have no livestock/enterprise prerequisite, so both blocks are plantable on the opening fields.
- **Handler.** `recordCropPlan` (`crop-plan.ts:287`) stores `CropPlan`; `applyPlantCompletion` (`crop-completion.ts`) folds rotation/herbicide fitness into a persisted product; `rotationAcceptance` (`field-history.ts:149`) is consulted by planting tools/advisories.
- **Engine mutation.** Field history array is appended/merged per crop-year (`withFieldHistory`, `withFieldHistoryOncePerCropYear`); zone history keyed `fieldId:zoneId` and merged with latest-per-year winning (`field-history.ts#mergeFieldZoneHistoriesToField`); rotation quality factor is a single clamped multiplier in `crop-quality.ts`.
- **Scheduler / Night caller.** `runScheduler` (`scheduler/index.ts:655`) dispatches plant orders; `createAgronomySystem` (`engine/agronomy.ts`) advances stands nightly; `advanceStoredCropQuality` (`crop-quality.ts`) ages lots at Night; carry-over guard `engine/scheduler/carry-over.ts#plowObligationResumeDecision` uses history markers.
- **Persisted state and invariants.** `field.history`/zone histories bounded to four seasons; `assertHistoryAndGradedLots` (`invariants-extra.ts:2318`) validates bounds and date ordering.
- **Observation / alert.** `fieldDecisionProjection` (`observe-alerts.ts`) publishes rotation advisory; `get_field_budget` reads the plan; `plantingWindowsForCrop` (`tools/work-order-planning.ts`) emits deadline observations with `enablingTool: plant_field`.
- **Ledger / NAV settlement.** `cropPlanBudget` is caller-assumption-only, not a posted cost; rotation affects realized yield/grade through `crop-quality.ts#refinedRotationQualityFactor` and the harvest lot value, settling through `crop-completion-harvest.ts` and the shared sale paths. No double-posting key is needed because history write is deduped per crop-year.
- **Exact source symbols.** `engine/crop-plan.ts#recordCropPlan`; `engine/field-history.ts#withFieldHistory`, `#withFieldHistoryOncePerCropYear`, `#rotationAcceptance`, `#yearsSinceHistoryCrop`, `#rotationDiversityIndex`; `engine/crop-quality.ts#refinedRotationQualityFactor`, `#ROTATION_INTERVAL_YEARS`; `engine/state/invariants-extra.ts#assertHistoryAndGradedLots`.
- **Evidence class.** **source-verified**; rotation constants/interval prose is **committed-artifact** (`lat.md/crops.md#Crop quality and rotation memory`).

## Guard checks

- **Exposed / reachable / executed / effective / observable / durable / repeatable.** All pass in source. In particular: a flower cut and an oilseed harvest on the same field both append history, but the flower path uses `withFieldHistoryOncePerCropYear` for whole-field final cuts and per-cut dedupe for zoned fields, so two enterprises sharing one field do not double-apply a rotation penalty.
- **Negative guard:** `rotationAcceptance` returns a penalty factor, never a refusal — an agent is not silently blocked from a tight sunflower sequence; the sequence is visible as a field read before planting.

No findings filed against this stage.
