# Stage 10 — Failure modes and recovery

**Stage verdict:** Partial
**Findings:** F-02, F-04, F-G1
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Rejections | `tools/registry/infrastructure.ts` | source-verified |
| Power guards | `power-system.ts#generatorUsable / #advancePowerNight` | source-verified |

## Complete trace

- **Exposed:** specific codes
- **Reachable:** all guards reachable
- **Executed:** rejected repair mints nothing
- **Effective:** outage response needs the power seam
- **Observable:** low-reserve alert live
- **Settled:** no double posting
- **Repeatable:** guards fail closed

## Fix / next step

Close registration/power seam, storm and observation gaps.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `advanceInfrastructureNight`, `observe-alerts.ts#noticeEnablingTool`, `lastDueNoticeYearIndex`. No dispatcher probe, live provider, `bun test` or full suite was run.
