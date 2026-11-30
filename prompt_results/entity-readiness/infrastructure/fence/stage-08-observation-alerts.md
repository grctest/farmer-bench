# Stage 8 — Observation and alerts (`fence`)

**Verdict: Partially functional.** Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**: status tool `get_infrastructure_status` (`infrastructure.ts:335-387`): Pass (also exposes `serviceFactor`). Observation view `projectInfrastructureView` (`observe-views.ts:1270-1369`) has no asset array: Fail (FEN-04). Notice map `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:2214-2316`): Fail (FEN-04). Due cadence `advanceInfrastructureNight:1707-1743`: Fail (FEN-05). Security alerts via `farm-security.ts#securityAlerts`: Pass.

**Complete trace**: read-only tools in every phase → status handler maps condition/due/overdue/failed/serviceFactor and enabling tool (failed→repair, overdue→inspect) → `buildObservation` uses `noticeEnablingTool(code)` only (`observe-views.ts:2760`), dropping state-carried enabling tools and returning undefined for due/`INFRASTRUCTURE_FAILED_FENCE` codes → Night emits a fresh due notice each night from day 140 → no ledger effect. Exact symbols: `get_infrastructure_status`, `projectInfrastructureView`, `NOTICE_TOOL_BY_CODE`, `noticeEnablingTool`, `securityAlerts`.

**Findings**: FEN-04, FEN-05 (Medium each).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — enabling tools are honoured, but projectInfrastructureView still has no assets array**. Current authority/authorities: `observe-views.ts notice.enablingTool`, `projectInfrastructureView (no assets array)`. Theft consequence is live via `THEFT_UPLIFT_BY_ASSET.fence` and `theftExposureFactor`. No dispatcher probe, live provider, `bun test` or full suite was run.
