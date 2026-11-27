# Findings and fixes — generator

Severity: Critical > High > Medium > Low. All findings are **source-verified**; none is runtime-probed. Overall: 0 Critical, 2 High, 4 Medium, 2 Low (plus F-G1 for generator).

## F-01 [High] `construct` work orders cannot restore this asset through the normal order path

**Evidence (source-verified).** `applyInfrastructureConstruction` (infrastructure-assets.ts:565-651) and `CONSTRUCT_CONDITION_GAIN_PCT = 10` (:89) exist, and the repair tool calls the helper for a completed `construct` work order (infrastructure.ts:245-296). But `createOperationWorkOrder` requires a `structureId` that exists in `state.structures` (tools/registry-work-orders.ts:296-337), registering a generator asset creates no structure row, and `applyFieldOperationCompletion` only calls `applyStructureConstruction` for `construct_structure` effects (crop-operations.ts:1211-1219). The work-order branch is reachable only by reusing an order bound to an unrelated structure.

**Fix (exact file/symbol).** In `createOperationWorkOrder` (tools/registry-work-orders.ts) add a `construct_infrastructure` effect arm keyed by `assetId` when no `structureId` is present; in `applyFieldOperationCompletion` (crop-operations.ts:1211) dispatch that arm to `applyInfrastructureConstruction`; validate the work order's asset id matches the repaired asset in `repair_infrastructure_asset` (infrastructure.ts:245).

**Regression scenarios.** Positive: fail the asset, create+complete a construct work order bound to its asset id, repair by work order -> condition +10, `failed=false`, one stamp. Negative: replay the same work order id -> `NO_CONSTRUCT_REMAINING`, no condition/cash change; an order bound to another structure -> `PRECONDITION_FAILED`.

## F-02 [High] Storm damage never reaches this infrastructure asset

**Evidence (source-verified).** `applyStructureWeatherDamage` supports `assetIds` with a 40% cap (infrastructure-assets.ts:751-866), but the live storm caller `events.ts:611-616` passes only `{eventId,severity,clock,seed}`. With no `assetIds` and no `fieldId`, the asset loop returns each asset untouched (:811-817). The exported `STRUCTURE_DAMAGE_EVENT_IDS` (:92-98) has no live caller; the live set is `STORM_DAMAGE_EVENT_IDS` (events.ts:73-77). Flood does reach assets (`applyFloodAssetExposure`, :1215-1245, called at events.ts:638).

**Fix (exact file/symbol).** Pass the exposed asset ids/`fieldId` from `createEventSystem` (events.ts:611) into `applyStructureWeatherDamage`; wire or delete `STRUCTURE_DAMAGE_EVENT_IDS`.

**Regression scenarios.** Positive: seeded hail on the asset's field reduces condition by <= 40 and the failure/service gates read the new value. Negative: an already-stormed event id or a protected asset produces no second damage.

## F-03 [Medium] Scheduler field-block pause hides the failed asset

**Evidence (source-verified).** `infrastructureFieldGate` (infrastructure-service.ts:266-290) returns `FIELD_BLOCKED_BY_<KIND>` with `failedAssetIds`, `failedKinds`, `scope` and `enablingTool`, but its only live caller is the status tool (infrastructure.ts:373). The scheduler pause at scheduler/index.ts:830-849 still uses `pauseWorkOrder(order,'weather','field not trafficable',...)` and `WORK_ORDER_PAUSED`.

**Fix (exact file/symbol).** In scheduler/index.ts:824-849 call `infrastructureFieldGate(state, order.fieldId)` and emit its code/data plus `enablingTool:'repair_infrastructure_asset'`.

**Regression scenarios.** Positive: a failed generator asset pauses the named order with its id and repair hint. Negative: an unscoped asset is reported with `scope:'unscoped'` rather than as weather.

## F-04 [Medium] Observation omits the asset and two notice codes lack an enabling tool

**Evidence (source-verified).** `projectInfrastructureView` (observe-views.ts:1505-1604) has no infrastructure-asset array; `NOTICE_TOOL_BY_CODE` (observe-alerts.ts:2208-2307) maps `INFRASTRUCTURE_FAILED` but not `INFRASTRUCTURE_INSPECTION_DUE` or `INFRASTRUCTURE_FAILED_{KIND}`, so `noticeEnablingTool` (:2310-2316) returns undefined for a due notice or a kind-specific failure notice.

**Fix (exact file/symbol).** Add an `assets` projection in `projectInfrastructureView` reusing `get_infrastructure_status` fields; add `INFRASTRUCTURE_INSPECTION_DUE: 'inspect_infrastructure_asset'` and a prefix rule for `INFRASTRUCTURE_FAILED_*` in `NOTICE_TOOL_BY_CODE`.

**Regression scenarios.** Positive: a due notice offers `inspect_infrastructure_asset` and a failed notice offers `repair_infrastructure_asset` in `buildObservation`. Negative: a healthy on-time asset publishes no enabling tool.

## F-05 [Medium] `protect_flood_assets` refuses infrastructure asset ids

**Evidence (source-verified).** `protectAssetsFromFlood` can stamp infrastructure assets (infrastructure-assets.ts:1106-1116), but the tool builds `knownIds` from structures and machines only (infrastructure.ts:745-748) and returns `UNKNOWN_ASSET` for any generator asset id (:749-756).

**Fix (exact file/symbol).** Add `state.extendedSystems?.infrastructure?.assets.map(a=>a.id)` to `knownIds` in `protect_flood_assets` (infrastructure.ts:745) and return `protectedInfrastructureAssetIds` in the tool data (:803-811).

**Regression scenarios.** Positive: sandbagging a generator asset during a flood window stamps it and the next flood night leaves condition unchanged. Negative: an unknown id still returns `UNKNOWN_ASSET`.

## F-06 [Low] Schema over-advertisement and stale/divergent helpers

**Evidence (source-verified).** The four infrastructure tools have no hand-written schema; `input-schema-fallbacks.json#tools.register_infrastructure_asset` still lists `conditionPct`/`dueDay`/`repairCostCents` which the handler ignores (infrastructure.ts:167-171). `infrastructureAssetNavCents` (infrastructure-service.ts:299-305) is a divergent, uncalled NAV helper, and `STRUCTURE_DAMAGE_EVENT_IDS` (infrastructure-assets.ts:92-98) has no live caller.

**Fix (exact file/symbol).** Remove/mark-read-only the ignored properties in `input-schema-fallbacks.json`; delete or align `infrastructureAssetNavCents` with `scoring-nav-helpers.ts#infrastructureAssetNavValueCents`; delete or wire `STRUCTURE_DAMAGE_EVENT_IDS`.

**Regression scenarios.** Positive: provider schema rejects a call with a forged `dueDay` before dispatch. Negative: a valid `assetId`/`kind` still dispatches.

## F-07 [Medium] Registration creates an immediate NAV/cash asymmetry

**Evidence (source-verified).** The tool registers at `conditionPct:80` (infrastructure.ts:162) while NAV prices `basis*condition/100` with basis 100,000c (scoring-nav-helpers.ts:35-48, infrastructure-service.ts:72-80). Cash falls 100,000c but the NAV sub-bucket rises only 80,000c. Economic viability cannot be established without a runtime season.

**Fix (exact file/symbol).** Either register at `conditionPct:100` in `register_infrastructure_asset` (infrastructure.ts:162) or price the NAV bucket at the paid basis when condition is the opening condition; document the chosen basis.

**Regression scenarios.** Positive: register -> NAV asset equals cash spent. Negative: a second registration of the same id is rejected with no cash/NAV change.

## F-G1 [Medium] Registering the infrastructure generator does not create power capacity

**Evidence (source-verified).** `generatorInfrastructureFactor` (power-system.ts:112-123) only DERATES an existing power seam. `register_infrastructure_asset` never calls `installGenerator` (power-system.ts:322-366); capacity, fuel and `autoTransfer` come from buying a `generator_auto_transfer` automation asset (automation-assets.ts:213). `generatorUsable` also requires `power.generatorFuelL > 0` and an automation asset (power-system.ts:124-141). A registered generator asset with no power seam provides no backup power.

**Fix (exact file/symbol).** In `register_infrastructure_asset` (infrastructure.ts), when `kind === 'generator'`, call `installGenerator` with published kW/fuel, or add a distinct tool that binds the infrastructure asset to the power seam; disclose the requirement in the registration response.

**Regression scenarios.** Positive: register generator + buy transfer switch + refuel -> `powerAvailable` true during a seeded outage and fuel burns at 0.05 L/kW-night. Negative: a failed generator asset -> `generatorUsable` false and automation stops with a named enabling tool.
