# Stage 03 — Night failure and notices

**Verdict: Partial — failure state live; notice repeats (ENT-04).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Night call from `automation.ts` | `engine/automation.ts:22,383` | Live with seed | S |
| Risk `min(0.9, ((100−condition)/100)×0.2 + overdueDays×0.002)` | `infrastructure-assets.ts:1408-1418` | Exact, seeded `infrastructure-night:<year>:<id>` | S |
| Only uninspected overdue assets | `infrastructure-assets.ts:1404-1406` | Failed/already-inspected/not-due skipped | S |
| `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` | `infrastructure-assets.ts:1457-1494`; `INFRASTRUCTURE_FAILED_FIELD_ENTRANCE` via `infrastructure-service.ts:238-242` | Kind-specific notices with ids and enabling tool | S |

## Complete trace

- **Scheduler / Night caller**: `automation.ts:383`.
- **Engine mutation**: failure stamps + condition loss + service derates.
- **Observation / alert**: notices carry `failedAssetIds`, `enablingTool:'repair_infrastructure_asset'`.
- **Finding ENT-04**: due notice re-emitted nightly (`infrastructure-assets.ts:1431-1436,1459-1462`). Fix: per-year `lastDueNoticeYearIndex`.
- **Positive regression**: day 180 one notice; day 181 none. **Negative**: failure notices still fire while failed.
- **Evidence class**: S; no runtime probe.
