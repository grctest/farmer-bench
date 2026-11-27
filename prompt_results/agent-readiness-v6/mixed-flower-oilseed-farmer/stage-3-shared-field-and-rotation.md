# Stage 3 — Shared field and rotation (mixed flower + oilseed sunflower)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `record_crop_plan`, `rotationAcceptance`, `yearsSinceHistoryCrop`, `withFieldHistory`; both blocks write history, neither double-applies a rotation penalty, and a tight sunflower sequence is visible before planting.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries` (`record_crop_plan`); `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries:108` | source-verified | Registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `field_id`/`crop_id` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Catalog crop id validated. |
| Handler | `src/farmbench/engine/crop-plan.ts#recordCropPlan:213` | source-verified | Agent budget recorded. |
| Engine mutation | `src/farmbench/engine/field-history.ts#withFieldHistory:17`, `#rotationAcceptance:74`, `#yearsSinceHistoryCrop:40`, `#rotationDiversityIndex:128`; `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` | source-verified | Rotation penalty reaches quality once. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | History ages across years. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots:1910` | source-verified | Bounded four-season history. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | Tight sequence visible. |
| Ledger / NAV / scoring | `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` | source-verified | Standing value priced. |

## Positive path

Shared rotation is real for catalog crops: `withFieldHistory:17` writes field history, `rotationAcceptance:74` and `yearsSinceHistoryCrop:40` score tight sequences, `rotationDiversityIndex:128` reports diversity, `refinedRotationQualityFactor` applies one quality penalty, and `assertHistoryAndGradedLots:1910` bounds the four-season record. A tight sunflower sequence is visible before planting.

## Negative / guard path

Only the sunflower block writes history; a flower block cannot be planted (Stage 2), so there is no second enterprise to share the field or rotation with. The "neither double-applies a rotation penalty" test cannot be exercised. No flower rotation history record exists.

## Findings

- **MS-01:** no flower crop to write shared history — see [findings-and-fixes.md](findings-and-fixes.md). No stage-unique source-verified defect beyond the missing id.
