# Stage 1 — History write

**Claim under test:** `withFieldHistory` writes one record per crop year and
`cropHistorySequence` / `yearsSinceHistoryCrop` survive the year boundary.

**Result: Fully functional** (one Low caveat, RS-E). All applicable gates pass for
the described reality.

Evidence class: **source-verified** throughout; no runtime probe.

## End-to-end trace

| Gate | What was checked | Source symbol | Evidence |
|---|---|---|---|
| Exposed | The public surface does not have a dedicated "write history" tool; history is written as a side effect of the two registered mutation tools `plant_field` (`domain: field_work`, `action: plant`, `phase: '*'`) and `harvest_field` (`domain: field_work`, `action: harvest`, `phase: '*'`). Both are registered once (name uniqueness asserted at `registry.ts#TOOL_BY_NAME`) and provider-visible (`#isAgentAdmitted`, `#providerVisibleTools`). Their closed schemas come from `schemaWithExtraArgs('plant_field'/'harvest_field', 'field_work', …)`. | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME`, `#providerVisibleTools`, `#exportToolSchemas` | source-verified |
| Reachable | `availableToolsForState` filters by phase, `agentSafe`, `placeholder`, `available(state)` and `prerequisite`; neither tool carries a hidden state predicate. Work-order capacity/inventory gates are enforced before the mutation (`createPlantingWorkOrder`/`createHarvestWorkOrder`), and rejection returns the unchanged `state`. | `src/farmbench/tools/registry.ts#availableToolsForState`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Executed | A completed harvest work order settles via `applyCropWorkOrderCompletion` → `applyHarvestCompletion` → `withHarvestHistoryOncePerCropYear` (whole-field) or `applyZoneDECommit` → `harvestZone` → `mirrorHarvestZoneHistories` (zoned). A completed plant work order settles via `applyPlantCompletion`. `normalizeToolArgKeys` then `validateToolArgs` then `invokeTool` route the call to the registered handler. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`, `#withHarvestHistoryOncePerCropYear`; `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` | source-verified |
| Effective | `withFieldHistory` appends a `{cropId, yearIndex, yieldPerAcre?}` row, replaces a row whose `yearIndex` matches (authoritative year key), and keeps `history.slice(-4)`. `withFieldHistoryOncePerCropYear` / `withHarvestHistoryOncePerCropYear` guard on `(cropId, yearIndex)` so a repeat call cannot duplicate a crop-year. | `src/farmbench/engine/field-history.ts#withFieldHistory`, `#hasHistoryRecordForCropYear`, `#withFieldHistoryOncePerCropYear`; `src/farmbench/engine/crop-completion-harvest.ts#withHarvestHistoryOncePerCropYear` | source-verified |
| Observable / recoverable | `get_field_status` publishes the bounded series verbatim: `fieldHistory: (field.fieldHistory ?? []).slice(-4).map(...)`. The plant tool emits `rotation_interval_short:...` warnings and `lastHarvestCropId` is disclosed in nutrient advice. Rejections are specific and non-destructive (`UNKNOWN_FIELD`, `PLANT_BACK_RESIDUE`, `BLOCK_FIELD_OCCUPIED`). | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (field view); `src/farmbench/tools/registry-work-order-planting.ts#collectPlantingWarnings`; `src/farmbench/engine/observe-alerts.ts#nutrientAdvice` | source-verified |
| Settled / durable | `FieldState.fieldHistory` is carried on the persisted field, so `advanceClock` only increments `yearIndex` and does not clear it. `assertHistoryAndGradedLots` rejects length > 4, non-integer/negative/out-of-order years, duplicate years, empty crop ids and non-finite/negative yields. `cropHistorySequence` reads the persisted rows; `yearsSinceHistoryCrop` returns `currentYearIndex - lastYear` from them. | `src/farmbench/engine/clock.ts#advanceClock`; `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots`; `src/farmbench/engine/field-history.ts#cropHistorySequence`, `#yearsSinceHistoryCrop` | source-verified |
| Repeatable / economical | The same write/guard/invariant path runs every crop-year; no per-run one-shot flag exists. Economic contribution is indirect (history feeds quality and NAV through the stages below); not separately proven. | `src/farmbench/engine/field-history.ts#withFieldHistoryOncePerCropYear` | source-verified |

## Evidence matrix

| Claim | Symbol | Evidence class |
|---|---|---|
| One row per crop-year, four-season bound | `field-history.ts#withFieldHistory` (`slice(-4)`, year-keyed replacement) | source-verified |
| Once-per-crop-year idempotency | `field-history.ts#withFieldHistoryOncePerCropYear`; `crop-completion-harvest.ts#withHarvestHistoryOncePerCropYear` | source-verified |
| Sequence survives rollover | `clock.ts#advanceClock` (fields untouched); `field-history.ts#cropHistorySequence` | source-verified |
| Years-since query | `field-history.ts#yearsSinceHistoryCrop` | source-verified |
| Structural bounds enforced | `state/invariants-extra.ts#assertHistoryAndGradedLots` | source-verified |
| Same-year cover row precedence | `field-history.ts#withFieldHistory` (year-only replacement) — RS-E, Low | source-verified |

## Caveat (RS-E, Low)

A cover-mix termination row written earlier in the same crop-year is replaced by the
cash-crop harvest row because replacement is keyed on `yearIndex` alone. The behavior
is deliberate (the source comment calls the year key authoritative) and keeps the
one-row-per-year invariant, but the cover crop is no longer visible in `fieldHistory`.
Fix and regression scenarios are in [findings-and-fixes.md](findings-and-fixes.md).
