# 10. Failure modes and recovery

## Scope

Enumerate out-of-stage pest, insufficient cash, blocked label/PHI, weather-washed spray, untreated outbreak, forged efficacy and duplicate treatment; verify each rejection is specific, non-destructive and recoverable.

## Evidence matrix

| Failure | Gate / source | Evidence | Result |
|---|---|---|---|
| Out-of-stage pest | `pests.ts#profileForCropState` stage filter; `agronomy.ts#pestPressureComponents` susceptible check | source-verified | pressure contributes 0 outside `susceptibleStages` (waterhemp: emergence/vegetative/flowering); no state corruption |
| Insufficient cash | `registry-work-orders.ts#createSprayWorkOrder` | source-verified | `INSUFFICIENT_FUNDS` with `requiredCents`, `availableCreditCents`, `enablingTool: 'borrow_operating_line'` |
| Blocked label/PHI/buffer | `work-order-label-checks.ts#checkStandardSprayBlocks` / `#checkZoneSprayBlocks`; `field-work.ts#spray_field` | source-verified | `LABEL_VIOLATION` with blocks; `LABEL_RATE_EXCEEDED`; `PRECONDITION_FAILED` (drift `sprayDriftDecision`); no effects on refusal |
| Weather-washed spray | `crop-operations.ts` `sprayRainWashoffFactor` (~1107) and `sprayCoverageEfficacy` | source-verified | lower efficacy at completion, not a rejection; retreatment possible |
| Untreated outbreak | `pests.ts#pestQualityFloor`, `soil.ts#advanceWeedSeedbank`, `observe-alerts.ts#weedManagementAlerts` | source-verified | quality floor 0.45 under outbreak; seedbank grows ~0.06/day; alert names `scout_field` |
| Caller-forged efficacy/cost | `field-work.ts#spray_field` schema; `createSprayWorkOrder` argument reads | source-verified | no efficacy/cost argument exists; closed schema rejects unknown keys |
| Duplicate treatment | `field-work.ts#spray_field` `duplicateSprayForField` → `DUPLICATE_SPRAY`; `agronomy.ts#ledgerRecordsWeedOrder` charge dedupe | source-verified | specific code; second charge skipped |
| Invalid mechanical tool | `registry-work-orders.ts#resolveOperationSeams` (booking) vs `crop-operations.ts` `weedToolDecision` (completion) | source-verified | **not refused at booking**; completion on `!allowed` mutates seedbank and `sprayDamage` — destructive |
| Queue/inventory | `createSprayWorkOrder` → `QUEUED` (`INSUFFICIENT_INVENTORY`, enabling `order_input`); `EXPIRED_STOCK` | source-verified | recoverable with a named enabling tool |

## Trace

- **Non-destructive refusals:** all booking gates return before any state write; the dispatcher commits only on `OK`.
- **Recovery:** each rejection carries `code` and, where relevant, `enablingTool`.
- **Defect:** the mechanical tool misuse path is destructive and delayed to completion (F-03).

## Status

- Evidence class: `source-verified`
- Outcome: **partially wired** — most failures specific and recoverable; invalid mechanical tool is destructive at completion
- Related finding: F-03
