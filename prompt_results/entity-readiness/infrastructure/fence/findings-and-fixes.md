# Findings and fixes — fence

All findings below are **source-verified** against current `src/` (direct reads, 2026-11-28). None is runtime-probed. Overall: 0 Critical, 2 High, 4 Medium, 1 Low. Re-verification of the prior pack found **no finding resolved by recent source changes**; each gap below is still present in the current tree. Prior reports are **historical/committed-artifact** and are not evidence of current behavior.

## F-01 [High] `construct` work orders cannot restore this asset through the normal order path

**Evidence (source-verified).** `applyInfrastructureConstruction` (`engine/infrastructure-assets.ts#applyInfrastructureConstruction`, lines 565-651) and `CONSTRUCT_CONDITION_GAIN_PCT = 10` (line 89) exist, and the repair tool calls the helper for a completed `construct` work order (`tools/registry/infrastructure.ts#repair_infrastructure_asset`, lines 245-296). But `createOperationWorkOrder` (`tools/registry-work-orders.ts#createOperationWorkOrder`, lines 335-341) rejects a `construct` order with no `structureId`; registering a `fence` asset creates no `state.structures` row (`register_infrastructure_asset` only calls `addInfrastructureAsset`); and `applyFieldOperationCompletion` (`engine/crop-operations.ts#applyFieldOperationCompletion`, lines 1216-1225) dispatches `applyStructureConstruction` only for `construct_structure` effects. The repair-tool work-order branch does not validate that the completed order's structure matches the repaired asset, so it is reachable only by misapplying an order bound to an unrelated structure. A failed job grants no free condition (`built.applied === false` -> `PRECONDITION_FAILED`).

**Fix (exact file/symbol).** In `createOperationWorkOrder` (`tools/registry-work-orders.ts`) add a `construct_infrastructure` effect arm keyed by `assetId` when no `structureId` is present; in `applyFieldOperationCompletion` (`engine/crop-operations.ts`) dispatch that arm to `applyInfrastructureConstruction`; in `repair_infrastructure_asset` (`tools/registry/infrastructure.ts`) validate the order's bound asset id equals `assetId`.

**Regression scenarios.** Positive: fail the fence, create+complete a construct work order bound to its asset id, repair by work order -> condition +10, `failed=false`, one `lastConstructWorkOrderId` stamp. Negative: replay the same work-order id -> `PRECONDITION_FAILED`/`NO_CONSTRUCT_REMAINING` with no condition/cash change; an order bound to another structure -> `PRECONDITION_FAILED`.

## F-02 [High] Storm damage never reaches this infrastructure asset

**Evidence (source-verified).** `applyStructureWeatherDamage` (`engine/infrastructure-assets.ts#applyStructureWeatherDamage`, lines 751-866) accepts `assetIds` and caps storm damage at `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` (line 101), but the live storm caller (`engine/events.ts`, lines 621-635) passes only `{eventId, severity, clock, seed}`. With `assetIds === undefined` and `fieldId === undefined`, the asset loop returns each asset untouched (lines 811-817). `STRUCTURE_DAMAGE_EVENT_IDS` (lines 92-98) has no live caller; the live set is `STORM_DAMAGE_EVENT_IDS` in `events.ts`. Flood damage does reach assets: `applyFloodAssetExposure` (lines 1142-1290) is called from `events.ts` line 650. Consequence: a stormed fence publishes `STRUCTURE_STORM_DAMAGE` for structures but never derates the fence condition or its theft-deterrence service.

**Fix (exact file/symbol).** Pass exposed `assetIds` (or the event's `fieldId`) from `createEventSystem` (`engine/events.ts` line 623) into `applyStructureWeatherDamage`; wire or delete `STRUCTURE_DAMAGE_EVENT_IDS` (`engine/infrastructure-assets.ts` line 92).

**Regression scenarios.** Positive: seeded hail on the fence's field reduces condition by <= 40, and `theftExposureFactor`/status read the new value. Negative: an already-stormed event id (`lastStormDamageEventId`) produces no second damage; a protected asset is unaffected by flood.

## F-03 [Medium] Scheduler field-block pause hides the failed asset

**Evidence (source-verified).** `infrastructureFieldGate` (`engine/infrastructure-service.ts#infrastructureFieldGate`, lines 266-290) returns `FIELD_BLOCKED_BY_<KIND>` with `failedAssetIds`, `failedKinds`, `scope`, `enablingTool:'repair_infrastructure_asset'`, but its only live caller is the status tool (`tools/registry/infrastructure.ts` line 373). The scheduler still gates via the boolean helper `infrastructureBlocksField` and emits `pauseWorkOrder(order,'weather','field not trafficable',...)` with `WORK_ORDER_PAUSED` / `enablingTool:'advance_one_day'` (`engine/scheduler/index.ts`, lines 824-849). The agent is told to advance a day, not to repair the failed fence.

**Fix (exact file/symbol).** In `engine/scheduler/index.ts` lines 824-849, call `infrastructureFieldGate(state, order.fieldId)` and emit its `code`/`data` plus `enablingTool:'repair_infrastructure_asset'` when blocked by an infrastructure asset.

**Regression scenarios.** Positive: a failed fence pauses the named order with its asset id and repair hint. Negative: an unscoped failed asset is reported with `scope:'unscoped'` rather than as a generic weather pause.

## F-04 [Medium] Observation omits the asset and two notice codes lack an enabling tool

**Evidence (source-verified).** `projectInfrastructureView` (`engine/observe-views.ts`, lines 1539-1637) returns `machines`, `structures`, `power`, `binDustRisk`, `winterisation` — no infrastructure-asset array. `NOTICE_TOOL_BY_CODE` (`engine/observe-alerts.ts`, lines 2214-2315) maps `INFRASTRUCTURE_FAILED` to `repair_infrastructure_asset` but not `INFRASTRUCTURE_INSPECTION_DUE` nor the kind-specific `INFRASTRUCTURE_FAILED_FENCE` emitted by `advanceInfrastructureNight` (lines 1479-1493). `noticeEnablingTool` (line 2318) therefore returns `undefined` for a due notice or a kind-specific failure notice. The status tool remains rich (`get_infrastructure_status` discloses condition, due day, overdue days, failed state and next tool), so this is an observation-surface gap, not a hidden-state gap.

**Fix (exact file/symbol).** Add an `assets` projection to `projectInfrastructureView` reusing the `get_infrastructure_status` fields; add `INFRASTRUCTURE_INSPECTION_DUE: 'inspect_infrastructure_asset'` and a prefix rule for `INFRASTRUCTURE_FAILED_*` in `NOTICE_TOOL_BY_CODE`.

**Regression scenarios.** Positive: a due notice offers `inspect_infrastructure_asset` and a failed notice offers `repair_infrastructure_asset` in `buildObservation`, with the asset's condition/due day visible. Negative: a healthy on-time asset publishes no enabling tool.

## F-05 [Medium] `protect_flood_assets` refuses infrastructure asset ids

**Evidence (source-verified).** `protectAssetsFromFlood` (`engine/infrastructure-assets.ts`, lines 1070-1135) can stamp infrastructure assets and returns `protectedInfrastructureAssetIds`, but the tool (`tools/registry/infrastructure.ts#protect_flood_assets`, lines 735-813) builds `knownIds` from `state.structures` and `state.machinery.machines` only (lines 745-748) and returns `UNKNOWN_ASSET` for any fence asset id (lines 749-756). The tool's `data` also omits `protectedInfrastructureAssetIds`. A sandbagging call therefore cannot protect the fence before a flood night.

**Fix (exact file/symbol).** Add `state.extendedSystems?.infrastructure?.assets.map(a => a.id)` to `knownIds` in `protect_flood_assets` (`tools/registry/infrastructure.ts` line 745) and return `result.protectedInfrastructureAssetIds` in the tool `data` (lines 803-811).

**Regression scenarios.** Positive: sandbagging the fence during a flood window stamps it and the next flood night leaves its condition unchanged. Negative: a genuinely unknown id still returns `UNKNOWN_ASSET`; a no-flood call without payment returns `NO_FLOOD`.

## F-06 [Low] Schema over-advertisement and stale/divergent helpers

**Evidence (source-verified).** The four infrastructure tools have no hand-written `inputSchema`; `tools/input-schema-fallbacks.json#tools.register_infrastructure_asset` still lists `conditionPct`, `dueDay`, `repairCostCents`, which the handler derives from state and echoes as `ignoredArgs` (`tools/registry/infrastructure.ts`, lines 166-171). `infrastructureAssetNavCents` (`engine/infrastructure-service.ts`, lines 299-305) is re-exported but has no value caller — scoring uses `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` (`engine/scoring.ts` line 557). `STRUCTURE_DAMAGE_EVENT_IDS` has no caller.

**Fix (exact file/symbol).** Remove/mark read-only the ignored properties in `tools/input-schema-fallbacks.json`; delete or align `infrastructureAssetNavCents` with `infrastructureAssetNavValueCents`; delete or wire `STRUCTURE_DAMAGE_EVENT_IDS`.

**Regression scenarios.** Positive: provider schema rejects a call with a forged `dueDay` before dispatch. Negative: a valid `assetId`/`kind` still dispatches.

## F-07 [Medium] Registration creates an immediate NAV/cash asymmetry

**Evidence (source-verified).** The tool registers at `conditionPct: 80` (`tools/registry/infrastructure.ts` line 162) while NAV prices `basis * condition/100` minus a repair-cost write-down (`engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents`, lines 35-48, with basis 100,000c from `infrastructureRegistrationCostCents`). Cash falls 100,000c but the NAV sub-bucket rises only ~80,000c. Enterprise economics cannot be established without a runtime season; this is a source-derived accounting observation, not a runtime claim.

**Fix (exact file/symbol).** Either register at `conditionPct: 100` in `register_infrastructure_asset` (`tools/registry/infrastructure.ts` line 162) or price the opening NAV bucket at the paid basis; document the chosen basis in `lat.md/scoring.md`.

**Regression scenarios.** Positive: register -> NAV asset value equals cash spent. Negative: a second registration of the same id is rejected with no cash/NAV change.

## Re-verification / now-fixed items

- **None.** Every finding above was re-derived from current source and remains present. There is no recently-fixed prior finding to remove.
- Premise corrections from the prior pack (not fixes, no source change): the live field-work consumer is `tools/registry/field-work-irrigation-gates.ts`, not `tools/registry/field-work.ts`; all cited line numbers were refreshed.
- Confirmed live and therefore NOT recorded as gaps: `theftExposureFactor`/`theftDeterrenceFactor` (`engine/farm-security.ts`, lines 76-105, 425) consume fence condition via `infrastructureKindFactor`; a passed inspection updates `lastInspectedDay/YearIndex` and overdue days persist across years via `registeredYearIndex` (`infrastructure-service.ts#infrastructureOverdueDays`).
