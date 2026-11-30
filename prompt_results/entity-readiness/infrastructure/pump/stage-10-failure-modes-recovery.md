# Stage 10 — Failure modes and recovery

**Stage verdict:** Partial
**Findings:** F-02, F-04, F-05
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Rejection codes | `tools/registry/infrastructure.ts` | source-verified |
| Night failure | `infrastructure-assets.ts#advanceInfrastructureNight` | source-verified |
| Field gate | `scheduler/index.ts 826-862` | source-verified |

## Complete trace

- **Exposed:** specific codes for unknown asset, cash, no construct remaining
- **Reachable:** all guards reachable through public tools
- **Executed:** rejected repair posts no cash and grants no condition
- **Effective:** field block clears on repair; spoilage/NAV restore
- **Observable:** failed notice names asset and repair tool; due notice lacks enabling tool
- **Settled:** no destructive side effects on rejection
- **Repeatable:** guard paths fail closed

## Fix / next step

Close observation and storm/flood gaps; all other rejections already specific and non-destructive.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `advanceInfrastructureNight`, `observe-alerts.ts#noticeEnablingTool`, `lastDueNoticeYearIndex`. No dispatcher probe, live provider, `bun test` or full suite was run.
