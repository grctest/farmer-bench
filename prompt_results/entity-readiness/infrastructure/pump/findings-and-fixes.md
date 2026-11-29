# Findings and fixes — pump

All active findings **source-verified** against current `src/` (2026-11-28); none runtime-probed. 0 Critical, 2 High, 3 Medium, 1 Low active. Prior packs are **historical/committed-artifact**.
## F-01 [High] construct work orders cannot restore this asset

**Evidence (source-verified).** `applyInfrastructureConstruction` (`infrastructure-assets.ts` 813-899) with `CONSTRUCT_CONDITION_GAIN_PCT=10` (92) and idempotency on `lastConstructWorkOrderId` is live in the repair tool (`infrastructure.ts` 245-296). But `createOperationWorkOrder` (`registry-work-orders.ts` 300-339) rejects `construct` without a real `structureId`, registering a pump creates no structure row, and `applyFieldOperationCompletion` (`crop-operations.ts` 1216-1217) dispatches only `construct_structure`. The repair tool does not verify the completed order is bound to this asset.

**Fix.** Add a `construct_infrastructure` effect keyed by `assetId` in `createOperationWorkOrder`; dispatch it in `applyFieldOperationCompletion`; validate order-to-asset binding in `repair_infrastructure_asset`.

**Regression.** + fail pump, complete an asset-bound construct order, repair → +10 condition, `failed:false`, one stamp; − replayed order → `NO_CONSTRUCT_REMAINING`, other-structure order → `PRECONDITION_FAILED`.

## F-02 [High] storm damage never reaches this asset

**Evidence (source-verified).** `applyStructureWeatherDamage` (`infrastructure-assets.ts` 1001-1145, cap 40) accepts `assetIds`, but `events.ts` 818-832 calls it with only `{eventId,severity,clock,seed}`; with no ids/field the asset loop (1050-1072) leaves every asset untouched. `STRUCTURE_DAMAGE_EVENT_IDS` (95-101) is exported but uncalled; flood reaches assets only via `applyFloodAssetExposure` (`events.ts` 846-852).

**Fix.** Pass exposed asset ids/`fieldId` from `events.ts` 820; wire or delete `STRUCTURE_DAMAGE_EVENT_IDS`.

**Regression.** + seeded hail on the pump field reduces condition ≤40 and `waterSystemStatus` reads the derate; − replayed/protected asset takes no second hit.

## F-04 [Medium] observation omits assets; two notice codes lack an enabling tool

**Evidence (source-verified).** `projectInfrastructureView` (`observe-views.ts` 1270-1368) returns machines/structures/power but no asset array. `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts` 2214-2316) maps `INFRASTRUCTURE_FAILED` only; `INFRASTRUCTURE_INSPECTION_DUE` and the kind-specific `INFRASTRUCTURE_FAILED_PUMP` (emitted at `infrastructure-assets.ts` 1707-1743 via `infrastructureFailureCode`, `infrastructure-service.ts` 245-248) resolve to undefined.

**Fix.** Add an assets projection to `projectInfrastructureView`; add due and `INFRASTRUCTURE_FAILED_*` prefix rules in `NOTICE_TOOL_BY_CODE`.

**Regression.** + due notice offers `inspect_infrastructure_asset`, failed notice offers repair and observation lists the pump; − healthy pump discloses no enabling tool.

## F-05 [Medium] `protect_flood_assets` refuses infrastructure asset ids

**Evidence (source-verified).** `protectAssetsFromFlood` (`infrastructure-assets.ts` 1320+) stamps infrastructure assets, but the tool (`infrastructure.ts` 735-813) builds `knownIds` from structures/machines only (745-748) and rejects pump ids with `UNKNOWN_ASSET`; its result omits `protectedInfrastructureAssetIds`.

**Fix.** Add infrastructure asset ids to `knownIds` and return `protectedInfrastructureAssetIds` in the tool result.

**Regression.** + sandbagging a pump during a flood protects it; − unknown id → `UNKNOWN_ASSET`, no flood → `NO_FLOOD`.

## F-07 [Medium] registration at condition 80 creates a cash/NAV asymmetry

**Evidence (source-verified).** The register tool posts the full 100,000c basis but records `conditionPct: 80` (`infrastructure.ts` 162); NAV prices `basis*condition/100` (`scoring-nav-helpers.ts` 35-48), so cash falls 100,000c while NAV rises ≈80,000c at registration.

**Fix.** Register at condition 100, or price opening NAV at the paid basis, and publish the basis.

**Regression.** + NAV asset equals cash spent; − duplicate id rejected with no cash/NAV change.

## F-06 [Low] schema over-advertisement and divergent/dead helpers

**Evidence (source-verified).** No hand-written infrastructure schema; fallback `register_infrastructure_asset` echoes ignored `conditionPct`/`dueDay`/`repairCostCents`. `infrastructureAssetNavCents` (`infrastructure-service.ts` 306-311) has no call site; scoring uses `infrastructureAssetNavValueCents`. `STRUCTURE_DAMAGE_EVENT_IDS` is also uncalled.

**Fix.** Mark ignored keys read-only in `input-schema-fallbacks.json`; delete/align the divergent helper; delete/wire the event-id constant.

**Regression.** + provider rejects a forged `dueDay`; − a valid kind/assetId still dispatches.

## Re-verification / now-fixed items

- **F-03 — RESOLVED:** scheduler field-block pause now discloses the failed asset. `scheduler/index.ts` 826-862 now calls `infrastructureFieldGate` and emits its code, `failedKinds`, `failedAssetIds`, `scope` and `enablingTool` (`repair_infrastructure_asset`) when a failed asset blocks a field. The prior "generic reason hides the asset" claim no longer reproduces.

- **Still present:** F-01, F-02, F-04, F-05, F-07, F-06.
- No source, test, config, catalog or `lat.md/` file was modified during this audit.
