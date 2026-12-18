# Stage 8: Observation and alerts

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_infrastructure_status` and the observation asset watch are provider-visible, registered once |
| Reachable | PASS | status tool `phase:'*'`; observation built every `buildObservation` call |
| Executed | PASS | both read the same persisted asset records |
| Effective | PARTIAL | status tool discloses the full pump row; `AssetWatchView` omits due day/overdue/service detail (`PU-STATUS-FIELD-PARITY`) |
| Observable and recoverable | PARTIAL | alerts carry `enablingTool`, but the watch does not show the 110-day due clock without an extra status call |
| Settled and durable | PASS | read-only projections; no state mutation |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool / action + schema:** `get_infrastructure_status` (`phase:'*'`, read-only, closed empty schema) in `src/farmbench/tools/registry/infrastructure.ts#...` (lines 415–470); `observe` tool calls `buildObservation`.
- **Availability predicate:** none — available in every phase.
- **Handler:** status tool maps every asset to a full row (§1); observation's `buildObservation` (`src/farmbench/engine/observe.ts#4013`) assembles `assetWatch: projectAssetWatch(state)` (`observe-views.ts#2800`) and merged alerts (`observe.ts#4679`).
- **Engine mutation:** none (read-only).
- **Scheduler/Night caller:** Night emits `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_INSPECTION_DUE`, kind-specific failure and `PUMP_DEPENDENT_ORDER_BLOCKED` notices; `noticeEnablingTool` (`observe-alerts.ts#4567–4580`) honours `notice.enablingTool` first, then the code map where `INFRASTRUCTURE_FAILED → repair_infrastructure_asset` (line 4446), then sales hints.
- **Persisted state and invariants:** observations are projections of persisted rows; no write.
- **Observation/alert:** `get_infrastructure_status` discloses `conditionPct`, `dueDay`, `overdueDays`, `daysUntilDue`, `failed`, `enablingTool`, `serviceFactor`, `serviceAvailable`, `waterServiceAvailable` (pump/well), plus field blocking codes. `AssetWatchView` (observe.ts#2662–2670) exposes only `assetId`, `kind`, `condition`, `serviceState`, `affects`, `enablingTool`, `pausedWorkOrderIds`, with `enablingTool` chosen as repair/inspect/ok by failed/overdue/degraded state (`observe-views.ts#2588–2613`). Rows and paused-id lists are capped (`MAX_ASSET_WATCH_ROWS`, `MAX_ASSET_WATCH_PAUSED_ORDERS`).
- **Ledger/NAV settlement:** none.
- **Exact source symbols:** `get_infrastructure_status` handler, `buildObservation`, `projectAssetWatch`, `AssetWatchView`, `noticeEnablingTool`, `mappedNoticeTool`.
- **Evidence class:** source-verified.

## Entity-specific checks

- Inspection/failure notices disclose state and the next enabling tool (`inspect_infrastructure_asset` / `repair_infrastructure_asset`) and are surfaced in the alert slice with `notice.enablingTool` preserved.
- The watch does not publish `dueDay`/`overdueDays`/`daysUntilDue`/`serviceFactor` for the pump, so an agent that does not call the status tool cannot see the 110-day clock. This is the sole stage gap.
- Capped projections are bounded and read-only; no hidden state is written.

## Findings

- `PU-STATUS-FIELD-PARITY` **Low** — observation asset rows carry fewer fields than `get_infrastructure_status`. Exact fix and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit

- Re-verified: `observe-views.ts#noticeEnablingTool` honours `notice.enablingTool` (the prior "honours enablingTool" resolution holds). The `AssetWatchView` field-parity gap remains open and is re-reported with the same finding ID.

Back to the [pack index](../README.md).
