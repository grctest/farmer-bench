# Stage 8 — Observation and alerts

**Stage verdict:** Partial
**Findings:** F-04
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| View | `observe-views.ts#projectInfrastructureView` | source-verified |
| Map | `observe-alerts.ts#NOTICE_TOOL_BY_CODE` | source-verified |

## Complete trace

- **Exposed:** power view has grid/fuel/load
- **Reachable:** notices emitted
- **Executed:** map validates registered tool names
- **Effective:** due/kind codes unresolved
- **Observable:** no asset array
- **Settled:** n/a
- **Repeatable:** notices stamped

## Fix / next step

Add asset projection and notice-map rules.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — enabling tools are honoured, but projectInfrastructureView still has no assets array**. Current authority/authorities: `observe-views.ts notice.enablingTool`, `projectInfrastructureView (no assets array)`. The prior "no enabling tool" leg is closed by `notice.enablingTool`; only the assets-array projection remains. No dispatcher probe, live provider, `bun test` or full suite was run.
