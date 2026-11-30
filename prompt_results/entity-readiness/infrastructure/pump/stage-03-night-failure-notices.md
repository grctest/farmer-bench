# Stage 3 — Night failure and notices

**Stage verdict:** Functional; notice-map gap
**Findings:** F-04
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Night risk 0.2/0.002 | `infrastructure-assets.ts#advanceInfrastructureNight` | source-verified |
| Notices emitted | `infrastructure-assets.ts 1707-1743` | source-verified |
| Night caller | `automation.ts#runNightAutomations` | source-verified |

## Complete trace

- **Exposed:** no dedicated tool; Night system caller is live
- **Reachable:** requires seeded clock and overdue uninspected asset
- **Executed:** risk = min(0.9, ((100−condition)/100)×0.2 + overdue×0.002); draw sets failed + −15
- **Effective:** failure flips service factors and field gates
- **Observable:** `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_INSPECTION_DUE` and `INFRASTRUCTURE_FAILED_PUMP` emitted; only the first is in the enabling-tool map
- **Settled:** state and notice persisted together
- **Repeatable:** one failure per year/asset; replay guarded by `failed === true`

## Fix / next step

Add due and `INFRASTRUCTURE_FAILED_*` prefix rules to `NOTICE_TOOL_BY_CODE`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `advanceInfrastructureNight`, `observe-alerts.ts#noticeEnablingTool`, `lastDueNoticeYearIndex`. No dispatcher probe, live provider, `bun test` or full suite was run.
