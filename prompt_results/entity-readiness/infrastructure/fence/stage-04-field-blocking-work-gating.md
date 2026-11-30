# Stage 4 — Field blocking and work gating (`fence`)

**Verdict: Fully functional.** Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**: Boolean gate — `infrastructureBlocksField` (`infrastructure-assets.ts:985-994`): Pass. Structured gate — `infrastructureFieldGate` (`infrastructure-service.ts:273-297`): Pass. Live consumers — `scheduler/index.ts:826-862`, `housing.ts:431-438` (pasture), `field-work-irrigation-gates.ts:46-63`: Pass. Recovery — repair clears `failed`; gate re-evaluates: Pass.

**Complete trace**: work-order/pasture/irrigation tools → gate mirrors the block predicate and returns `FIELD_BLOCKED_BY_<KIND>` with `failedAssetIds`, `failedKinds`, `scope`, `enablingTool:'repair_infrastructure_asset'` → scheduler pauses with that code/reason (prior gap resolved) → paused orders persisted and invariant-checked → status tool reports `blockingCode`/`failedKinds` for scoped assets → no cash posting on pause; repair posts one recorded cost. Exact symbols: `infrastructureBlocksField`, `infrastructureFieldGate`, `pauseWorkOrder`, `checkPastureCapacity`, `assertIrrigationOrderGates`.

**Finding**: none; prior "scheduler hides the failed asset" finding resolved in current source.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `scheduler/index.ts#infrastructureFieldGate`, `FIELD_BLOCKED_BY_<KIND>`, `repair_infrastructure_asset`. Theft consequence is live via `THEFT_UPLIFT_BY_ASSET.fence` and `theftExposureFactor`. No dispatcher probe, live provider, `bun test` or full suite was run.
