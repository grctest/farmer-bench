# Findings and fixes — gate

All findings **source-verified** against current `src/` (direct reads, 2026-11-28); none runtime-probed. Overall: 0 Critical, 2 High, 4 Medium, 1 Low. Re-verification of the prior pack found **no finding resolved** by recent source changes; prior reports are **historical/committed-artifact**.

## F-01 [High] `construct` work orders cannot restore this asset through the normal order path

**Evidence.** `applyInfrastructureConstruction` (`infrastructure-assets.ts#applyInfrastructureConstruction`, lines 565-651) and `CONSTRUCT_CONDITION_GAIN_PCT = 10` (line 89) are live in the repair tool (`tools/registry/infrastructure.ts`, lines 245-296). But `createOperationWorkOrder` (`tools/registry-work-orders.ts` lines 335-341) rejects `construct` without a real `structureId`; registering a `gate` creates no structure row; `applyFieldOperationCompletion` (`crop-operations.ts` lines 1216-1225) dispatches only `construct_structure`. The repair-tool branch does not check the order's bound asset, so it is reachable only by misapplying an unrelated structure order. Failed jobs grant no free condition.

**Fix.** `tools/registry-work-orders.ts#createOperationWorkOrder`: add `construct_infrastructure` effect keyed by `assetId`; `engine/crop-operations.ts#applyFieldOperationCompletion`: dispatch it to `applyInfrastructureConstruction`; `repair_infrastructure_asset`: validate order asset id matches `assetId`.

**Regression.** Positive: fail gate, complete asset-bound construct order, repair -> +10 condition, `failed:false`, one stamp. Negative: replayed order -> `NO_CONSTRUCT_REMAINING`; order bound to another structure -> `PRECONDITION_FAILED`.

## F-02 [High] Storm damage never reaches this asset

**Evidence.** `applyStructureWeatherDamage` (`infrastructure-assets.ts` 751-866, cap 40 at line 101, per-event idempotency) accepts `assetIds`, but the live storm caller `events.ts` lines 621-635 passes only `{eventId,severity,clock,seed}`; with no asset ids/field id the asset loop returns assets untouched (lines 811-817). `STRUCTURE_DAMAGE_EVENT_IDS` has no caller. Flood does reach assets via `applyFloodAssetExposure` (`events.ts` line 650).

**Fix.** Pass exposed asset ids/`fieldId` from `events.ts` line 623 into `applyStructureWeatherDamage`; wire or delete `STRUCTURE_DAMAGE_EVENT_IDS`.

**Regression.** Positive: seeded hail on the gate's field reduces condition <= 40 and the theft gate reads it. Negative: replayed event id or protected asset produces no second damage.

## F-03 [Medium] Scheduler field-block pause hides the failed asset

**Evidence.** `infrastructureFieldGate` (`infrastructure-service.ts` 266-290) returns `FIELD_BLOCKED_BY_<KIND>` with ids/kinds/scope/`enablingTool`, but its only caller is the status tool (`infrastructure.ts` line 373). Scheduler gates via `infrastructureBlocksField` and emits `WORK_ORDER_PAUSED`/`'field not trafficable'`/`advance_one_day` (`scheduler/index.ts` 824-849).

**Fix.** In `scheduler/index.ts` 824-849 call `infrastructureFieldGate` and emit its code/data plus `repair_infrastructure_asset`.

**Regression.** Positive: failed gate pauses the named order with its id and repair hint. Negative: unscoped asset reported with `scope:'unscoped'`.

## F-04 [Medium] Observation omits the asset and two notice codes lack an enabling tool

**Evidence.** `projectInfrastructureView` (`observe-views.ts` 1539-1637) has no infrastructure-asset array. `noticeEnablingTool` map (`observe-alerts.ts` 2214-2315) maps only `INFRASTRUCTURE_FAILED`; `INFRASTRUCTURE_INSPECTION_DUE` and `INFRASTRUCTURE_FAILED_GATE` (emitted at `infrastructure-assets.ts` 1479-1493) resolve to `undefined`.

**Fix.** Add an `assets` projection in `projectInfrastructureView`; add `INFRASTRUCTURE_INSPECTION_DUE: 'inspect_infrastructure_asset'` and a `INFRASTRUCTURE_FAILED_*` prefix rule in `NOTICE_TOOL_BY_CODE`.

**Regression.** Positive: due notice offers inspection, failed notice offers repair, observation shows the gate. Negative: healthy on-time gate discloses no enabling tool.

## F-05 [Medium] `protect_flood_assets` refuses infrastructure asset ids

**Evidence.** `protectAssetsFromFlood` (`infrastructure-assets.ts` 1070-1135) stamps infrastructure assets, but the tool (`infrastructure.ts` 735-813) builds `knownIds` from structures/machines only (745-748) and rejects gate ids with `UNKNOWN_ASSET`; result omits `protectedInfrastructureAssetIds`.

**Fix.** Include `state.extendedSystems?.infrastructure?.assets.map(a=>a.id)` in `knownIds` and return `protectedInfrastructureAssetIds` in tool data.

**Regression.** Positive: sandbagging a gate during a flood window protects it. Negative: unknown id -> `UNKNOWN_ASSET`; no flood without payment -> `NO_FLOOD`.

## F-06 [Low] Schema over-advertisement and stale/divergent helpers

**Evidence.** No hand-written schema for the infrastructure tools; fallback `register_infrastructure_asset` still lists ignored `conditionPct`/`dueDay`/`repairCostCents` (tool 166-171). `infrastructureAssetNavCents` (`infrastructure-service.ts` 299-305) has no value caller (scoring uses `scoring-nav-helpers.ts#infrastructureAssetNavValueCents`); `STRUCTURE_DAMAGE_EVENT_IDS` is uncalled.

**Fix.** Mark ignored keys read-only in `input-schema-fallbacks.json`; delete/align the divergent helper; delete/wire the event-id constant.

**Regression.** Positive: provider rejects a forged `dueDay`; negative: valid kind/assetId dispatches.

## F-07 [Medium] Registration creates an immediate NAV/cash asymmetry

**Evidence.** Register at `conditionPct:80` (`infrastructure.ts` line 162); NAV prices `basis*condition/100` (`scoring-nav-helpers.ts` 35-48) with 100,000c basis — cash -100,000c, NAV bucket +~80,000c.

**Fix.** Register at condition 100 or price opening NAV at paid basis; document in `lat.md/scoring.md`.

**Regression.** Positive: NAV asset equals cash spent; negative: duplicate id rejected with no cash/NAV change.

## Re-verification / now-fixed items

- **None.** Every finding re-derived from current source remains present.
- Premise corrections (documentation drift, not fixes): live field-work consumer is `tools/registry/field-work-irrigation-gates.ts`; line numbers refreshed.
- Confirmed live, NOT a gap: `theftExposureFactor` (`farm-security.ts` 76-105, 425) consumes gate condition via `infrastructureKindFactor` with `gate` uplift 0.2; overdue days persist across years via `registeredYearIndex`.
