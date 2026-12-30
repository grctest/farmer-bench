# Stage 1 — History write

## What the design requires

`withFieldHistory` writes one record per crop year, and `cropHistorySequence`
and `yearsSinceHistoryCrop` survive the year boundary. Source: `lat.md/crops.md`,
`lat.md/land-water.md#Crop history and rotation`.

## Stage verdict

**Fully functional (source-verified; not runtime-probed)** for the whole-field
history store, with one cross-mode inconsistency (cover-crop row replacement) and
one zoned-path invariant hazard recorded in
[findings-and-fixes.md](findings-and-fixes.md) (F-07, F-09).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `withFieldHistory` replaces the row with the same `yearIndex`, otherwise appends, then `slice(-4)` | source-verified | `src/farmbench/engine/field-history.ts#withFieldHistory` (L24-57) |
| Year key is authoritative so a double crop replaces that season | source-verified | comment L20-35 and loop L37-53 in `withFieldHistory` |
| `withFieldHistoryOncePerCropYear` skips a duplicate `(cropId, yearIndex)` | source-verified | `src/farmbench/engine/field-history.ts#withFieldHistoryOncePerCropYear` (L92) |
| `cropHistorySequence` maps the bounded history to oldest-first crop ids | source-verified | `src/farmbench/engine/field-history.ts#cropHistorySequence` (L102) |
| `yearsSinceHistoryCrop` is `currentYearIndex − last recorded yearIndex`, null on new ground | source-verified | `src/farmbench/engine/field-history.ts#yearsSinceHistoryCrop` (L110) |
| Bounded to four seasons by invariant | source-verified | `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` (L2619+) |
| Whole-field grain harvest writes the yielded row once per crop-year | source-verified | `src/farmbench/engine/crop-completion-harvest.ts#withHarvestHistoryOncePerCropYear` (L458), called L507/L531 |
| Year index increments at 365-day rollover | source-verified | `src/farmbench/engine/clock.ts` (`yearIndex = floor(daysElapsed / 365)`) |
| `get_field_status` publishes last four `fieldHistory` rows | source-verified | `src/farmbench/tools/registry/observability.ts` (L1159) |
| Cover-crop termination writes a `cover_mix` history row at the same `yearIndex` | source-verified | `src/farmbench/engine/crop-operations.ts#applyCoverTermination` (L1520-1565) |
| Tests pin history invariants and the `withFieldHistory` writer | committed-artifact | `tests/unit/engine/enh-field-history-invariant.test.ts`, `tests/unit/w2-soil-timing.test.ts` |

## Complete trace

| Element | Reality | Source symbol |
|---|---|---|
| Public tool / action | `harvest_field` (creates the harvest work order). History is written when the work order completes, not at order time. | `src/farmbench/tools/registry/field-work.ts` (order 17, L655) |
| Schema | Closed schema; `fieldId/field_id`, `zoneId/zone_id`, `zones[]`, harvest settings; `harvest_field` is phase `*` | `schemaWithExtraArgs('harvest_field', ...)` in `field-work.ts` L663-711 |
| Registration / availability | One `TOOL_REGISTRY` entry; `isAgentAdmitted` true; no `prerequisite`; available in every phase (`*`, but night is non-interactive for writes) | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `availableToolsForState` (L1092) |
| Dispatch | `invokeTool` → `invokeToolCore` → `normalizeToolArgKeys` → `validateToolArgs` (Ajv closed schema) | `src/farmbench/runner/dispatcher.ts` L1401-1402; `src/farmbench/runner/tool-validation.ts#validateToolArgs` L252 |
| Handler | `createHarvestWorkOrder` → (zoned) `createZonedHarvestWorkOrder` or whole-field path → scheduler | `src/farmbench/tools/registry-work-order-harvest.ts` L170-220 |
| Engine mutation | Whole-field grain: `applyHarvestCompletion` → `applyHarvestFieldChanges` → `withHarvestHistoryOncePerCropYear` → `withFieldHistory(field, crop.id, yearIndex, yieldPerAcre)`. Zoned: `applyZoneDECommit` → `harvestZone` → `appendZoneHistory` → `writeZones`/`mirrorHarvestZoneHistories` → `withFieldZoneHistories` → `mergeFieldZoneHistoriesToField` | `crop-completion-harvest.ts` L507/L531; `crop-zones.ts#harvestZone` L1310, `appendZoneHistory` L1631; `crop-zone-commit.ts` L1540-1560 |
| Scheduler / Night caller | Scheduler D/E completion: zoned orders settle per zone at `ZONE_COMPLETE` and again via `applyZoneDECommit`; unzoned orders on zoned fields fan out through `applyZoneDECommit`; otherwise `applyCropWorkOrderCompletion` | `src/farmbench/engine/scheduler/index.ts` L2660-2690 |
| Persisted state / invariants | `field.fieldHistory` ≤ 4 rows, ascending unique `yearIndex`, non-negative finite yield; `field.zoneHistories[zoneId]` ≤ 4 rows, ascending, unique `(cropId, yearIndex)` | `assertHistoryAndGradedLots` (`invariants-extra.ts` L2619+) |
| Observation / alert | `get_field_status` returns `fieldHistory` (last 4, with optional `yieldPerAcre`). Not included in the per-field `observation` object | `observability.ts` L1159; `observe.ts` field observations |
| Ledger / NAV | No direct ledger or NAV posting for the history row itself; the yielded lot that drives revenue/NAV is created in the same completion | `crop-completion-harvest.ts` harvest-to-inventory path |
| Evidence class | source-verified; committed-artifact for tests | |

## Gaps in this stage

- **Cover-crop row clobber (Low, F-07):** because `withFieldHistory` keys on
  `yearIndex` alone, a `cover_mix` row written at termination is replaced by the
  cash crop's row later in the same year (whole-field path). The zoned path keeps
  both rows in the zone series (`appendZoneHistory` does not de-duplicate by
  crop-year). The two modes disagree on same-year predecessor evidence.
- **Zoned duplicate hazard (Low, F-09):** `appendZoneHistory` appends without
  checking `(cropId, yearIndex)`. A repeat-cut zoned harvest (e.g. flowers)
  appends a duplicate pair, which `assertHistoryAndGradedLots` rejects on the
  next invariant sweep.
- **History is harvest-driven only:** planting does not write a history row
  (`withPlantingHistoryQuality` has no production caller — see F-06). A failed or
  abandoned stand disappears from history rather than scoring zero.

