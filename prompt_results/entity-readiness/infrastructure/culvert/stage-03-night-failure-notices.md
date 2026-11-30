# Stage 3 — Night failure and notices (`culvert`)

Verdict **Partially functional** (failure live; notice gaps). Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**

| Gate | Source | Result |
|---|---|---|
| Night caller | `automation.ts:22,385` → `advanceInfrastructureNight` (`infrastructure-assets.ts:1644-1746`) | Pass |
| Effective | Risk `min(0.9, ((100−c)/100)×0.2 + overdue×0.002)`; loss `max(0,c−15)` | Pass |
| Observable | `INFRASTRUCTURE_FAILED*`, `INFRASTRUCTURE_INSPECTION_DUE` | Partial (CUL-04/05) |

**Complete trace**: no public tool (Night-only) → availability requires an asset seam with assets → engine draws `uniform(seed,'machinery',day,'infrastructure-night:<year>:<id>',0)` for uninspected overdue assets, stamps failure and reduces condition by 15 → invariants validate failure dates → notices use `uniqueNoticeId` and carry `failedAssetIds`/`enablingTool` in state; `buildObservation` ignores those fields and resolves only `NOTICE_TOOL_BY_CODE` (`observe-views.ts:2760`), missing due and `INFRASTRUCTURE_FAILED_CULVERT` codes → due notices repeat nightly from day 120 → no cash posting; NAV reduced once via the live pricer. Exact symbols: `advanceInfrastructureNight`, `infrastructureFailureCode`, `uniqueNoticeId`, `noticeEnablingTool`.

**Findings**: CUL-04 (Medium), CUL-05 (Medium).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `advanceInfrastructureNight`, `observe-alerts.ts#noticeEnablingTool`, `lastDueNoticeYearIndex`. No dispatcher probe, live provider, `bun test` or full suite was run.
