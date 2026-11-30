# Stage 10 — Observation and recovery

**Stage verdict:** Partial
**Findings:** F-C4
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Observation | `observe.ts#buildObservation / observe-views.ts` | source-verified |
| Hold rejections | `storage.ts 1046-1083` | source-verified |

## Complete trace

- **Exposed:** hold rejections specific
- **Reachable:** n/a
- **Executed:** no destructive side effect on rejection
- **Effective:** no cooler load/setpoint/condition disclosed in observation
- **Observable:** status comes from hold responses only
- **Settled:** n/a
- **Repeatable:** retry safe

## Fix / next step

Add a cooler observation view exposing load, setpoints, nights held and next enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `observe-views.ts notice.enablingTool`, `repair_infrastructure_asset`. No dispatcher probe, live provider, `bun test` or full suite was run.
