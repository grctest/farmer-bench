# Stage 03 — Night failure and notices

**Verdict: Partial — failure/writes live; notice repetition is agent friction.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `advanceInfrastructureNight` called from `automation.ts` | `engine/automation.ts:22,383` | Live Night call with seed | S |
| Risk `min(0.9, ((100−condition)/100)×0.2 + overdueDays×0.002)` | `infrastructure-assets.ts:1408-1418` | Exact formula, seeded `infrastructure-night:<year>:<id>` on `machinery` stream | S |
| Applies to uninspected overdue assets | `infrastructure-assets.ts:1404-1406` | Skips failed, already-inspected-this-year, and not-yet-due assets | S |
| Emits `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` | `infrastructure-assets.ts:1457-1494` | Kind-specific code via `infrastructureFailureCode`, `failedAssetIds`, `enablingTool:'repair_infrastructure_asset'` | S |
| Notice with no state change? | No: failure path writes `failed` + `conditionPct - 15` (`1420-1427`); due-only notice has no state change by design | Silent failure is not the case; due notice repetition is INF-04 | S |

## Complete trace

- **Scheduler / Night caller**: `automation.ts#runNightAutomations` at `383` → `advanceInfrastructureNight(state, clock, seed)`.
- **Engine mutation**: asset failure stamps and condition loss; `applyInfrastructureServiceDerates`.
- **Persisted state / invariants**: `assertInfrastructureState` validates failure dates.
- **Observation / alert**: `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_INSPECTION_DUE`, `INFRASTRUCTURE_FAILED_DITCH` (`infrastructureFailureCode` at `infrastructure-service.ts:238-242`).
- **Finding INF-04 (Medium)**: `flagged` at `infrastructure-assets.ts:1431-1436` re-selects a due-but-uninspected asset every night, and `uniqueNoticeId` (`core/ids.ts`) derives a fresh id from day, so a `INFRASTRUCTURE_INSPECTION_DUE` notice spams each night until inspection. Fix: stamp `lastDueNoticeYearIndex` on first emission and suppress repeats within the same year.
- **Positive regression**: day 90 emits exactly one due notice; day 91 emits none until inspection or next year.
- **Negative regression**: a failed asset still emits its `INFRASTRUCTURE_FAILED` notice and kind-specific notice regardless of the due-notice marker.
- **Evidence class**: S; no runtime probe.
