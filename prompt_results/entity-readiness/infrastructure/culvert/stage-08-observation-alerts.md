# Stage 8 — Observation and alerts (`culvert`)

Verdict **Partially functional**. Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**

| Gate | Source | Result |
|---|---|---|
| Status tool | `get_infrastructure_status` (`infrastructure.ts:335-387`) | Pass |
| Observation view | `projectInfrastructureView` (`observe-views.ts:1270-1369`) no asset array | Fail (CUL-04) |
| Notice map | `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:2214-2316`) | Fail (CUL-04) |
| Due cadence | `advanceInfrastructureNight:1707-1743` | Fail (CUL-05) |

**Complete trace**: read-only tools in every phase → status handler maps condition, dueDay, overdueDays, failed, serviceFactor and an enabling tool (failed → repair, overdue → inspect) → `buildObservation` maps notices via `noticeEnablingTool(code)` only (`observe-views.ts:2760`), so state-carried `enablingTool` is dropped and `INFRASTRUCTURE_INSPECTION_DUE`/`INFRASTRUCTURE_FAILED_CULVERT` return undefined → Night emits a fresh due notice each night from day 120 → no ledger effect. Exact symbols: `get_infrastructure_status`, `projectInfrastructureView`, `NOTICE_TOOL_BY_CODE`, `noticeEnablingTool`, `uniqueNoticeId`.

**Findings**: CUL-04, CUL-05 (Medium each).
