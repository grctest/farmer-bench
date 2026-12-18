# Findings and fixes - culvert (culvert infrastructure asset)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired positive/negative regression scenario. Current-run counts: **Critical 0, High 1, Medium 1, Low 3**. All findings are **source-verified**; none was runtime-probed.

| ID | Severity | Status | Title |
|---|---|---|---|
| CU-CONSTRUCT-SCHEMA | High | Open | Public `start_work_order` schema omits `assetId`, so `construct_infrastructure` cannot be booked |
| CU-CONSTRUCT-COMPLETION-FRICTION | Medium | Open | Completing a `construct_infrastructure` work order grants no condition and emits no enabling hint |
| CU-GENERAL-SERVICE-DEAD-FIELD | Low | Open | Persisted `field.infrastructureServiceFactor` has no live consumer |
| CU-OBSERVATION-FIELD-PARITY | Low | Open (carried) | Observation `assets` rows expose fewer fields than `get_infrastructure_status` |
| CU-PROTECT-FLOOD-DOC-DRIFT | Low | Open | `protect_flood_assets` description omits infrastructure asset ids it accepts |

---

## CU-CONSTRUCT-SCHEMA

**Severity:** High  
**Status:** Open

**Claim.** The advertised "restore condition from a real `construct` work order" path is unreachable from the public tool surface. `createOperationWorkOrder` reads `assetId`/`asset_id` only when `operation === 'construct'` and creates `effectData.kind = 'construct_infrastructure'` (`src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`, lines 843-869), and `repair_infrastructure_asset` validates that binding (lines 316-345 of `tools/registry/infrastructure.ts`). But the only public tool that reaches that helper, `start_work_order` (`tools/registry/scheduler.ts#start_work_order`, line 348), declares `inputSchema: schemaWithExtraArgs('start_work_order','scheduler',{requiredAttachmentId, required_attachment_id, attachmentKind, attachment_kind, depthCm, passes})`. `schemaWithExtraArgs` builds its key set from `fallbackArgKeysFor('start_work_order')` (`tools/registry/schema-extras.ts#schemaWithExtraArgs`); `src/farmbench/tools/input-schema-fallbacks.json#start_work_order` contains `structureId`/`structure_id` but **no `assetId`/`asset_id`**. `validateToolArgs` enforces the closed `validationInputSchema` (`additionalProperties:false`) with Ajv (`runner/tool-validation.ts#validateToolArgs`, lines 290-316), so a provider call carrying `assetId` is rejected before the handler runs. A constructed culvert work order therefore cannot be booked, and the direct paid repair is the only reachable repair path.

**Evidence.** `src/farmbench/tools/registry/scheduler.ts#start_work_order`; `src/farmbench/tools/registry/schema-extras.ts#schemaWithExtraArgs`; `src/farmbench/tools/input-schema-fallbacks.json#start_work_order`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY` / `exportToolSchemas`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`. Evidence class **source-verified**.

**Fix.** Add `assetId` and `asset_id` to the `extras` passed to `schemaWithExtraArgs('start_work_order','scheduler', …)` in `src/farmbench/tools/registry/scheduler.ts#start_work_order` and to the `start_work_order` key list in `src/farmbench/tools/input-schema-fallbacks.json` (matching its handler's `stringArgAny(input,'assetId','asset_id')`). Alternatively register a dedicated closed `construct` tool entry whose schema admits `operation:'construct'`, `assetId`/`asset_id`, `structureId`/`structure_id`, `fieldId`/`field_id` and the ignored `conditionGain`; then add the name to `REQUIRED_TOOL_ARGS` if an alternative is required. Do not widen the schema with `additionalProperties:true`; keep the alias expansion path (`aliasExpandedSchema`) so `asset_id` validates too.

**Regression scenarios.**

- Positive: `start_work_order` with `{operation:'construct', assetId:'culvert-1', field_id:'f-1'}` returns `OK` and a work order whose `effectData.kind === 'construct_infrastructure'` and `assetId === 'culvert-1'`; a `conditionGain` of 99 is echoed as ignored and the stored gain is `CONSTRUCT_CONDITION_GAIN_PCT = 10`.
- Negative: the same call with an unknown `assetId` returns `UNKNOWN_ASSET` and posts no work order or cash; a call with a stray property not in the closed schema returns a structured validation issue and no state change.

---

## CU-CONSTRUCT-COMPLETION-FRICTION

**Severity:** Medium  
**Status:** Open

**Claim.** Even when a `construct_infrastructure` work order is completed, `applyFieldOperationCompletion` returns state unchanged for it: the construct branch only admits `effectData.kind === 'construct_structure'` (`src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, lines 1605-1613). Condition is applied only by a separate explicit `repair_infrastructure_asset` call with `work_order_id` → `applyInfrastructureConstruction`. The completion effects in `scheduler/index.ts` (progressed-order loop at lines 2538-2622) emit no `enablingTool`/`enablingArgs` pointing at that follow-up, so an agent that books and waits observes no culvert condition change and no next step. This is hidden two-step friction; it does not corrupt state or mint cash.

**Evidence.** `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/scheduler/index.ts` progressed-order completion loop; `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction`; `src/farmbench/tools/registry/infrastructure.ts#repair_infrastructure_asset`. Evidence class **source-verified**.

**Fix.** In `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, add a `construct_infrastructure` branch that calls `applyInfrastructureConstruction(state, {assetId: effectData.assetId, workOrderId: order.id, machineId: order.lastMachineId ?? undefined, clock: completedClock})` and returns `.state`; the helper is already idempotent on `lastConstructWorkOrderId`, so a duplicate completion is safe. If the two-step design is kept instead, emit a completion notice in `src/farmbench/engine/scheduler/index.ts` with `code:'CONSTRUCT_READY'`, `enablingTool:'repair_infrastructure_asset'` and `enablingArgs:{work_order_id: order.id, assetId: effectData.assetId}` so the next tool is discoverable; make sure `noticeEnablingTool` maps the code.

**Regression scenarios.**

- Positive: after a bound construct order completes, culvert `conditionPct` rises by exactly 10 (or the completion notice names `repair_infrastructure_asset` with the order id), and field service factor/NAV recompute from the new condition.
- Negative: completing the same order a second time, or calling `repair_infrastructure_asset` twice with the same `work_order_id`, applies no second gain and posts no cash (`NO_CONSTRUCT_REMAINING` on the second tool call).

---

## CU-GENERAL-SERVICE-DEAD-FIELD

**Severity:** Low  
**Status:** Open

**Claim.** `applyInfrastructureServiceDerates` persists `field.infrastructureServiceFactor` for every field from `fieldInfrastructureServiceFactor` (`src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates`, lines 242-271), but no live consumer reads that field anywhere in `src/` — the only other mention is its own change-detection comparison at line 257. The culvert's consequential path is the separate `field.drainage.assetServiceFactor`, which `effectiveDrainageCoefficientMmPerDay` consumes (`tile-drainage.ts:194`). On a field without tile drainage, a failed culvert therefore writes a persisted "service" factor that gates nothing — a partial mechanic / hidden state.

**Evidence.** `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` / `#applyInfrastructureServiceDerates`; whole-tree grep for `.infrastructureServiceFactor` returns only `infrastructure-service.ts:257`. Evidence class **source-verified**.

**Fix.** Either (a) delete the `field.infrastructureServiceFactor` declaration and write path from `infrastructure-service.ts` (module augmentation at lines 14-18, computation at line 248, change detection at 257, write at 262) and keep only `drainage.assetServiceFactor`, or (b) give it a live consumer by having a real gate (for example `infrastructureFieldGate` or a trafficability read) multiply by the persisted factor, and add a bound `[0,1]` check in `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState` so a stale or forged factor fails loudly.

**Regression scenarios.**

- Positive: a failed culvert persists a 0.55 factor on the relevant field and at least one live read/gate reflects it; repair restores exactly 1 and no stale factor remains.
- Negative: a field with no infrastructure assets has no factor written (stays absent/1), and a tampered factor outside [0,1] is rejected by `assertStateInvariants`.

---

## CU-OBSERVATION-FIELD-PARITY

**Severity:** Low  
**Status:** Open (carried from prior audit; unchanged in current source)

**Claim.** `projectInfrastructureView`'s `assets` rows expose `id`, `kind`, `conditionPct`, `dueDay`, `failed` and flood stamps only (`src/farmbench/engine/observe-views.ts`, lines 2843-2856), while `get_infrastructure_status` exposes those plus `repairCostCents`, `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable` and the field-block details (`src/farmbench/tools/registry/infrastructure.ts`, lines 427-468). The `assetWatch` projection does carry an enabling tool, so the agent is not blind, but the two reads disagree field-by-field for the same culvert. This is the prior audit's CU-STATUS-FIELD-PARITY, still open.

**Evidence.** `src/farmbench/engine/observe-views.ts#projectInfrastructureView` / `#projectAssetWatch`; `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`. Evidence class **source-verified** plus **historical** (prior report).

**Fix.** Project the same derived fields in `src/farmbench/engine/observe-views.ts#projectInfrastructureView` `assets` mapper — add `overdueDays: infrastructureOverdueDays(state, asset)`, `daysUntilDue`, `repairCostCents: asset.repairCostCents`, `enablingTool` (failed → `repair_infrastructure_asset`, overdue → `inspect_infrastructure_asset`, else `get_infrastructure_status`), `serviceFactor: infrastructureKindFactor(state, asset.kind, asset.fieldId)` and the `infrastructureFieldGate` details — or document the watch as a bounded summary and have the status tool be the declared authority for full rows.

**Regression scenarios.**

- Positive: for one culvert in a given state, every field present in both readouts agrees; a failed culvert shows `failedAssetIds` and `repair_infrastructure_asset` in both.
- Negative: a healthy unscoped culvert with no paused orders shows no blocking fields and a null/`get_infrastructure_status` enabling tool in both.

---

## CU-PROTECT-FLOOD-DOC-DRIFT

**Severity:** Low  
**Status:** Open

**Claim.** `protect_flood_assets`' description says it moves "listed machines" and sandbags "listed structures" (`tools/registry/infrastructure.ts`, lines 849-850), but `knownIds` includes `extendedSystems.infrastructure.assets` ids (lines 877-883) and `protectAssetsFromFlood` echoes `protectedInfrastructureAssetIds` (engine lines 1706-1734). An agent reading the schema/description may not realize it can protect a culvert before a flood night. The mechanic works; the advertisement is incomplete.

**Evidence.** `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` (`protect_flood_assets`); `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` / `#applyFloodAssetExposure`. Evidence class **source-verified**.

**Fix.** In `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`, update the `protect_flood_assets` description to state that `assetId` is a comma-separated list of machine, structure **and infrastructure asset** ids (e.g. `culvert-1`), and add a one-line note that protection is consumed by the next flood night; keep the closed schema and `asset_id` alias as-is.

**Regression scenarios.**

- Positive: `protect_flood_assets` with `assetId:'culvert-1'` during an active flood window returns `OK` and `protectedInfrastructureAssetIds` containing `culvert-1`; the next flood night leaves its condition unchanged.
- Negative: an unknown asset id returns `UNKNOWN_ASSET` and posts no sandbag cash; no flood window without `payForSandbags:true` returns `NO_FLOOD` with the 25,000c quote.

---

## Resolved since prior audit

Cross-checked against current `src/`; these are **not** re-reported as open. Evidence class **source-verified** for each cross-check (the originating change notes are **historical**).

- `events.ts` passes all infrastructure asset ids to `applyStructureWeatherDamage` and wires `STRUCTURE_DAMAGE_EVENT_IDS` (`events.ts:1177-1202`). Verified present.
- Construct work orders are `construct_infrastructure` keyed by `assetId` and the binding is validated in `tools/registry/infrastructure.ts#repair_infrastructure_asset` (`createOperationWorkOrder` at `registry-work-orders.ts:864-868`). Verified present; the remaining schema/completion gaps are CU-CONSTRUCT-SCHEMA and CU-CONSTRUCT-COMPLETION-FRICTION above, not the binding itself.
- `protect_flood_assets` admits infrastructure asset ids and echoes `protectedInfrastructureAssetIds` (`infrastructure.ts:877-883`, `infrastructure-assets.ts:1706-1734`). Verified present; only the description drift is open (CU-PROTECT-FLOOD-DOC-DRIFT).
- `lastDueNoticeYearIndex` / `lastFailureNoticeYearIndex` suppress repeat notices (`advanceInfrastructureNight:3215-3237`), cleared on repair by `withoutNoticeStamps`. Verified present.
- `infrastructure-service.ts#infrastructureAssetNavCents` delegates to `infrastructureAssetNavValueCents` (`infrastructure-service.ts:336-342`). Verified present.
- Registration records `conditionPct:100` (`tools/registry/infrastructure.ts:225`), closing the cash/NAV asymmetry. Verified present.
- The failed-asset field block names ids/kinds with `repair_infrastructure_asset` in `scheduler/index.ts:964-1000`. Verified present.
- `observe-views.ts#noticeEnablingTool` path honours `notice.enablingTool` (`observe-views.ts:5184-5196`, `observe-alerts.ts#noticeEnablingTool`). Verified present.
- `infrastructure-service.ts#fieldInfrastructureServiceFactor` persists a general derate and the tile-drainage 0.55 derate consumes the persisted `field.drainage.assetServiceFactor` (`tile-drainage.ts:194`). Verified present; the general field's lack of a consumer is CU-GENERAL-SERVICE-DEAD-FIELD above.

Back to the [pack index](README.md).
