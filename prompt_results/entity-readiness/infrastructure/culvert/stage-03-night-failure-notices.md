# Stage 03 — Night failure and notices

**Verdict: Partial — failure state live; due notice repeats (CUL-04).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `advanceInfrastructureNight` called from `automation.ts` | `engine/automation.ts:22,383` | Live Night call with seed | S |
| Risk `min(0.9, ((100−condition)/100)×0.2 + overdueDays×0.002)` | `infrastructure-assets.ts:1408-1418` | Exact formula, seeded `infrastructure-night:<year>:<id>` | S |
| Applies to uninspected overdue assets | `infrastructure-assets.ts:1404-1406` | Skips failed/already-inspected/not-due | S |
| Emits failure/due notices | `infrastructure-assets.ts:1457-1494` | `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_INSPECTION_DUE`, `INFRASTRUCTURE_FAILED_CULVERT` via `infrastructureFailureCode` (`infrastructure-service.ts:238-242`) | S |
| Notice with no state change | Failure path writes stamps + condition loss; due-only notice has no state change by design | Not silent failure | S |

## Complete trace

- **Scheduler / Night caller**: `automation.ts:383`.
- **Engine mutation**: asset failure/condition + service derates.
- **Persisted state / invariants**: invariant validates failure dates.
- **Observation / alert**: notices carry `failedAssetIds` and `enablingTool:'repair_infrastructure_asset'`.
- **Finding CUL-04 (Medium)**: `flagged` at `1431-1436` re-emits a due notice nightly; `uniqueNoticeId` gives a fresh id each day. Fix: a per-year `lastDueNoticeYearIndex` stamp.
- **Positive regression**: day 120 emits one due notice; day 121 emits none.
- **Negative regression**: failure notices still fire every night while failed, with unique ids.
- **Evidence class**: S; no runtime probe.
