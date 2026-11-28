# Stage 08 — Observation and alerts (fence)

**Intent.** The agent can see each fence's condition, due day, overdue days, failed state and the next enabling tool; rejection codes are specific.

## End-to-end trace

| Gate | Current source (source-verified) | Result |
|---|---|---|
| Public tool | `get_infrastructure_status` (order 59.94, phase `*`) maps all assets with `...asset`, `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable`, and field-block data | Pass |
| Enabling tool logic | Failed -> `repair_infrastructure_asset`; overdue -> `inspect_infrastructure_asset`; else `null` (lines 349-354) | Pass |
| Night alerts | `INFRASTRUCTURE_FAILED` (with `enablingTool`) and `INFRASTRUCTURE_INSPECTION_DUE` published in `advanceInfrastructureNight` (lines 1457-1494) | Pass |
| Notice enablement map | `noticeEnablingTool` (`observe-alerts.ts#NOTICE_TOOL_BY_CODE`) maps `INFRASTRUCTURE_FAILED` only; due and kind-specific codes return `undefined` | F-04 |
| Observation view | `projectInfrastructureView` (observe-views.ts 1539-1637) has machines/structures/power/binDustRisk/winterisation — no infrastructure-asset array | F-04 |
| Alert codes | `FLOOD_ASSET_DAMAGE` -> `protect_flood_assets`, `STRUCTURE_STORM_DAMAGE` -> `repair_structure` mapped | Pass |
| Ledger / NAV | Observation is read-only | Pass |

## Evidence matrix

| Claim | Symbol | Evidence | Status |
|---|---|---|---|
| Status disclosure | `infrastructure.ts` lines 341-386 | source-verified | Pass |
| Next enabling tool | lines 349-354 | source-verified | Pass |
| Due-notice code emitted but unmapped | `advanceInfrastructureNight` lines 1470 + `observe-alerts.ts` map | source-verified | F-04 |
| Observation omits assets | `observe-views.ts` lines 1555-1637 | source-verified | F-04 |

**Findings:** F-04 (Medium). The status tool alone gives a capable agent what it needs; the consolidated observation and two notice codes are the gap. **Regression:** positive — due notice offers `inspect_infrastructure_asset`, failed notice offers `repair_infrastructure_asset`, and the observation includes the fence with due day; negative — a healthy on-time fence discloses no enabling tool.
