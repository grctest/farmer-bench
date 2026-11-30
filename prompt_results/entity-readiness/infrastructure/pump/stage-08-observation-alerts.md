# Stage 8 — Observation and alerts

**Stage verdict:** Partial
**Findings:** F-04
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Observation view | `observe-views.ts#projectInfrastructureView 1270-1368` | source-verified |
| Notice enabling map | `observe-alerts.ts#NOTICE_TOOL_BY_CODE 2214-2316` | source-verified |
| Kind-specific codes | `infrastructure-service.ts#infrastructureFailureCode 245-248` | source-verified |

## Complete trace

- **Exposed:** status tool is richer than compact observation
- **Reachable:** notices are emitted on failure/due
- **Executed:** `noticeEnablingTool` resolves only registered references
- **Effective:** `INFRASTRUCTURE_INSPECTION_DUE` and `INFRASTRUCTURE_FAILED_PUMP` resolve to undefined
- **Observable:** compact `infrastructure` view has machines/structures/power but no asset array
- **Settled:** n/a
- **Repeatable:** notices are idempotently stamped

## Fix / next step

Add an assets projection to `projectInfrastructureView`; add due/`INFRASTRUCTURE_FAILED_*` map rules.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — enabling tools are honoured, but projectInfrastructureView still has no assets array**. Current authority/authorities: `observe-views.ts notice.enablingTool`, `projectInfrastructureView (no assets array)`. The prior "no enabling tool" leg is closed by `notice.enablingTool`; only the assets-array projection remains. No dispatcher probe, live provider, `bun test` or full suite was run.
