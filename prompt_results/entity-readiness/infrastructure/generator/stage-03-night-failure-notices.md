# Stage 3 — Night failure and notices

**Stage verdict:** Functional; notice-map gap
**Findings:** F-04
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Night risk | `infrastructure-assets.ts#advanceInfrastructureNight` | source-verified |
| Notices | `infrastructure-assets.ts 1707-1743` | source-verified |

## Complete trace

- **Exposed:** Night system only
- **Reachable:** seeded overdue asset
- **Executed:** risk min(0.9, 0.2·deficit + 0.002·overdue)
- **Effective:** failed state + derates
- **Observable:** `INFRASTRUCTURE_FAILED_GENERATOR` unmapped
- **Settled:** state+notice
- **Repeatable:** once per year/asset

## Fix / next step

Map `INFRASTRUCTURE_INSPECTION_DUE` and `INFRASTRUCTURE_FAILED_*` codes.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `advanceInfrastructureNight`, `observe-alerts.ts#noticeEnablingTool`, `lastDueNoticeYearIndex`. No dispatcher probe, live provider, `bun test` or full suite was run.
