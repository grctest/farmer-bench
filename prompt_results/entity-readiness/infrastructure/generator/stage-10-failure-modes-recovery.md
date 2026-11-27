# Stage 10 — Failure modes and recovery — generator

**Verdict: Partial (source-verified).** Tool rejections are specific and mostly non-destructive; the scheduler pause is generic and a rejected repair cannot mint condition/cash.

## Evidence matrix

| Guard | Code | Non-destructive | Evidence |
|---|---|---|---|
| Unknown asset / field | `UNKNOWN_ID` / `UNKNOWN_FIELD` | yes | infrastructure.ts:242-244; scheduler pause field branch :824-838 |
| Insufficient cash | `INSUFFICIENT_CASH` | yes | infrastructure.ts:125-131,304-310 |
| Healthy asset repair | `PRECONDITION_FAILED`/`NO_REPAIR_NEEDED` | yes | infrastructure.ts:297-303 |
| Missing/unfinished construct order | `PRECONDITION_FAILED` + `enablingTool:start_work_order` | yes | infrastructure.ts:253-263 |
| Duplicate construct restoration | `NO_CONSTRUCT_REMAINING` | yes | infrastructure.ts:274-284; infrastructure-assets.ts:582-593 |
| Failed field block | `WORK_ORDER_PAUSED`/`weather` | pause only, auto-resume | scheduler/index.ts:830-849 |

## Trace

- Overdue inspection -> `INFRASTRUCTURE_INSPECTION_DUE` notice (no enabling tool, F-04). Failed asset -> `INFRASTRUCTURE_FAILED` + kind-specific notice with repair tool (infrastructure-assets.ts:1457-1495).
- Blocked field -> scheduler pause with hardcoded weather reason (F-03); status tool discloses `blockingCode`/`failedAssetIds` instead (infrastructure.ts:370-383).
- A rejected repair does not mint condition or cash: the no-op guard returns unchanged state before any ledger posting, and the work-order branch posts `costCents:0` only after a completed order (:285-295).
- Lien-blocked sale is a separate, generic sale gate (`SALE_REQUIRES_LIEN_RELEASE`, observe-alerts.ts:2236) and is not specific to this asset.

No runtime probe.
