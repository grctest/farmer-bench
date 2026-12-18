# Stage 8: Observation and alerts

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

Persona: seed `gate-audit-140`, ruleset `standard`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_infrastructure_status` (phase `*`) and `observation.infrastructure.assetWatch` are live |
| Reachable | PASS | status available in every phase; asset watch embedded in `buildObservation` |
| Executed | PASS | both read persisted assets through the same engine helpers |
| Effective | PARTIAL | status discloses due day and overdue days; asset-watch row omits them |
| Observable and recoverable | PARTIAL | enabling tools present on both; parity gap remains |
| Settled and durable | PASS | notice dedup and once-per-year stamps keep the alert stream stable |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Status tool.** `src/farmbench/tools/registry/infrastructure.ts#get_infrastructure_status` (59.94, `*`) returns per asset: full `InfrastructureAssetState` (condition, dueDay, failed, repairCostCents, stamps), `overdueDays`, `daysUntilDue`, `enablingTool` (`repair_infrastructure_asset` when failed, `inspect_infrastructure_asset` when overdue, else null), `serviceFactor`, `serviceAvailable`, and (for a fielded asset) `blockingCode`/`failedAssetIds`/`failedKinds`/`scope` from `infrastructureFieldGate`.
- **Observation assembly.** `src/farmbench/engine/observe.ts#buildObservation` takes `infrastructureView` from context (line 4058) and publishes it as `observation.infrastructure` (line 4622); `src/farmbench/engine/observe-views.ts#projectInfrastructureView` (2778) sets `assetWatch: projectAssetWatch(state)` (2800).
- **Asset watch row.** `src/farmbench/engine/observe-views.ts#projectAssetWatch` (2588–2695) maps each gate asset to an `AssetWatchView` with `assetId`, `kind`, `condition`, `serviceState` (`blocked`/`degraded`/`ok` from `infrastructureKindFactor` and `failed`), `enablingTool`, `affects` and `pausedWorkOrderIds`. It computes `overdue = infrastructureOverdueDays(...) > 0` only to select the enabling tool; it does **not** publish dueDay, overdueDays, failed stamp, repair cost or blocking code (GT-03).
- **Alerts/notices.** `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` emits `INFRASTRUCTURE_INSPECTION_DUE` and `INFRASTRUCTURE_FAILED` (+ kind code) with `enablingTool` (stage 3). `src/farmbench/engine/observe-views.ts` lines 5184–5197 project `state.notices` via `noticeEnablingTool(notice).enablingTool` into the prioritized, action-first notice slice (resolved prior item), so a failed gate's notice carries `repair_infrastructure_asset` into the agent view.
- **Enabling-tool integrity.** `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` and `#installRegisteredToolNames` validate notice/deadline hints against provider-visible names; both `inspect_infrastructure_asset` and `repair_infrastructure_asset` are registered and visible.

## Entity-specific checks

- Status tool discloses condition, due day, overdue days and failed state plus the next enabling tool — source-verified.
- Failure/inspection alerts carry the enabling tool and the failed asset id — source-verified.
- Asset-watch row is thinner than the status tool: no due day/overdue days/failed stamp/repair cost/blocking code — source-verified (GT-03, the prior `GT-STATUS-FIELD-PARITY` finding, still open).
- Committed artifact caveat: `docs/reference/tools/...` tool schemas are dated evidence; no runtime dispatch was re-probed.

## Findings

- GT-03 (Low) — observation asset rows carry fewer fields than `get_infrastructure_status`. See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
