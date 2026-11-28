# Stage 03 — Night failure and notices (fence)

**Intent.** On each Night, overdue uninspected assets face a second failure risk and emit specific notices with state changes and a next tool.

## End-to-end trace

| Gate | Current source (source-verified) | Result |
|---|---|---|
| Public tool / action | No direct tool; Night system via `engine/automation.ts#runNightAutomations` lines 376-387 | Pass |
| Scheduler/Night caller | `runNightAutomations` -> `advanceInfrastructureNight(state, clock, seed)` | Pass |
| Engine risk | `engine/infrastructure-assets.ts#advanceInfrastructureNight` lines 1402-1429: skip failed / inspected-this-year / before due; `risk = min(0.9, ((100-condition)/100)*0.2 + overdueDays*0.002)`; draw on `uniform(seed,'machinery',day,'infrastructure-night:<year>:<id>',0)` | Pass |
| State change | On draw < risk sets `failed`, `failedYearIndex`, `failedDay`, `conditionPct = max(0, condition-15)`; calls `applyInfrastructureServiceDerates` | Pass |
| Notices | `INFRASTRUCTURE_FAILED` with `failedAssetIds` + `enablingTool:'repair_infrastructure_asset'`, plus kind-specific `INFRASTRUCTURE_FAILED_FENCE` (`infrastructureFailureCode`), and `INFRASTRUCTURE_INSPECTION_DUE` for overdue uninspected assets | Pass for `FAILED`; F-04 for DUE/kind |
| Persisted state / invariants | Paired failure date stamps validated by `assertInfrastructureState`; notices appended with unique ids | Pass |
| Observation | `noticeEnablingTool` (`engine/observe-alerts.ts`) maps only `INFRASTRUCTURE_FAILED`; `INFRASTRUCTURE_INSPECTION_DUE` and `INFRASTRUCTURE_FAILED_FENCE` return `undefined` (F-04) | Partial |
| Ledger / NAV | Failure moves the single NAV bucket once via `asset.failed` (`infrastructureAssetNavValueCents`) | Pass |

## Evidence matrix

| Claim | Symbol | Evidence | Status |
|---|---|---|---|
| Night caller live | `automation.ts` line 385 | source-verified | Pass |
| Risk formula + 15-point loss | `advanceInfrastructureNight` lines 1407-1427 | source-verified | Pass |
| Notice codes + stamps | lines 1457-1494 | source-verified | Pass |
| Enabling-tool map gap | `observe-alerts.ts#NOTICE_TOOL_BY_CODE` lines 2214-2315 | source-verified | F-04 |

**Findings:** F-04 (Medium). A silent failure or a notice with no state change is NOT present — the failed draw mutates condition and stamps failure. **Regression:** positive — an overdue uninspected fence fails at Night, loses 15 condition and offers `repair_infrastructure_asset`; negative — an inspected-this-year or pre-due asset is skipped; replaying the same night does not double-stamp.
