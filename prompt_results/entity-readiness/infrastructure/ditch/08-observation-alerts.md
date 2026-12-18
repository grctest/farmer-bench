# Stage 8: Observation and alerts

**Stage verdict: Partially functional (source-verified).** Status and notice layers are complete; the observation asset-watch projection is thinner than the status tool (finding DI-STATUS-FIELD-PARITY). No runtime probe was performed.

## Persona / frame

Seed `ditch-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days. Surfaces checked: `get_infrastructure_status`, `observation.notices`, `observation.infrastructure.assetWatch`.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `get_infrastructure_status` (phase `'*'`) and the observation slice are registered. |
| Reachable | PASS | Read-only; available in every phase. |
| Executed | PASS | `buildObservation` calls `projectInfrastructureView` → `projectAssetWatch`. |
| Effective | PARTIAL | Notices and status disclose condition/due/overdue/failed/next tool; asset-watch row omits several fields (DI-STATUS-FIELD-PARITY). |
| Observable and recoverable | PASS | `notice.enablingTool` is honoured; failed/due/overdue rows point at repair/inspect tools. |
| Settled and durable | PASS | Read-only projection; no state mutation. |
| Repeatable and economical | Not re-probed | No fixed-seed run executed. |

## Complete trace

- **Public tool / action + schema.** `get_infrastructure_status` / `action: 'get_infrastructure'`, phase `'*'` (`tools/registry/infrastructure.ts:418`), read-only identity/filter args. `get_observation` (`tools/registry/observe.ts`) exposes `buildObservation` output.
- **Registration / availability predicate.** Both registered once, provider-visible, phase `'*'`.
- **Handler / engine mutation.** `get_infrastructure_status` maps each asset to `{...asset, overdueDays, daysUntilDue, enablingTool, serviceFactor, serviceAvailable, ...}` (427–467). `buildObservation` (`engine/observe.ts:4013`) assembles `infrastructure: infrastructureView` (4622) from `projectInfrastructureView` (`observe-views.ts:2778`), whose `assetWatch: projectAssetWatch(state)` (2800) is the bounded view.
- **Scheduler / Night caller.** None (read-only). `noticeEnablingTool` (`engine/observe-alerts.ts`) normalises notice hints; `enabling-tool-integrity` validates registered names.
- **Persisted state and invariants.** Projection reads `extendedSystems.infrastructure.assets`, `field.drainage`, paused work orders; no writes.
- **Observation / alert.** For a ditch row: `assetId`, `kind`, `condition`, `serviceState`, `affects`, `enablingTool`, `pausedWorkOrderIds` (`projectAssetWatch` 2666–2685). `serviceState` blocked for failed/factor≤0, degraded for factor<1 (2591–2596); enabling tool `repair_infrastructure_asset` when failed, `inspect_infrastructure_asset` when overdue (2603–2610). Rows capped by `MAX_ASSET_WATCH_ROWS` / `MAX_ASSET_WATCH_PAUSED_ORDERS` (2695, 2670).
- **Ledger / NAV settlement.** None (read-only).
- **Evidence class.** source-verified.

## Entity-specific checks (ditch)

- `get_infrastructure_status` discloses condition, due day, overdue days, failed state, repair cost, service factor, and next enabling tool (`repair_infrastructure_asset` when failed, `inspect_infrastructure_asset` when overdue) — all present.
- Night `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` notices and the kind-specific `INFRASTRUCTURE_FAILED_DITCH` notice name the asset id and repair tool (Stage 3); `observe-views.ts` honours `notice.enablingTool`/pause tool (2679–2683).
- The asset-watch row does **not** carry `dueDay`, `overdueDays`, `serviceFactor` or blocking detail — DI-STATUS-FIELD-PARITY (Low). An agent reading only `observation.infrastructure` sees a coarser ditch than one calling status.

## Resolved since prior audit

- Confirmed current: `observe-views.ts:2679–2683` honours `notice.enablingTool`/pause tools. The prior caveat that the projection's `assets` rows carry fewer fields than `get_infrastructure_status` is re-verified and retained as DI-STATUS-FIELD-PARITY.

## Findings

- **DI-STATUS-FIELD-PARITY (Low)** — see `findings-and-fixes.md`.

Back to the [pack index](README.md).
