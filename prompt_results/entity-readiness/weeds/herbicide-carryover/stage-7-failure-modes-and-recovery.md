# Stage 7 - Failure modes and recovery

Verdict: **Fully functional** (source-verified; HC-01 Low). Runtime not re-probed.

## Evidence matrix

| Failure | Rejection | Specific? | Non-destructive? | Recoverable? | Evidence |
|---|---|---|---|---|---|
| Plant-back residue | `PRECONDITION_FAILED` + `PLANT_BACK_RESIDUE` with `requiredDays`, `elapsedDays`, `carryover`, `enablingTool` | Yes | Yes, no order created | Yes, wait/decay or switch crop | `src/farmbench/tools/registry/field-work.ts` (343-360) |
| Out-of-stage tool | Efficacy band returned | Yes | Yes | Yes | `src/farmbench/engine/application-constraints.ts#weedToolDecision` (911-968) |
| Over-large weed, mechanical | `WEED_TOO_LARGE_FOR_MECHANICAL` | Yes | Yes | Yes, herbicide | `application-constraints.ts` (936-944) |
| Hoe on non-row crop | `HOE_NON_ROW_CROP` | Yes | Yes | Yes | `application-constraints.ts` (924-934) |
| Unknown implement | `VALIDATION_ERROR` with `ownedImplements` and `enablingTool` | Yes | Yes | Yes | `src/farmbench/tools/registry-work-orders.ts` (1035-1053) |
| Insufficient cash | Finance/work-order gate | Yes | Yes | Yes | `agronomy.ts#weedCompletionCharges` (807-813) |
| Blocked label | `LABEL_RATE_EXCEEDED` | Yes | Yes | Yes | `application-constraints.ts#LABEL_RATE_EXCEEDED` |
| Duplicate application | `DUPLICATE_SPRAY` | Yes | Yes | Yes | `application-constraints.ts#DUPLICATE_SPRAY`; charge dedupe `agronomy.ts` (784-786) |

## Trace

The planting rejection is non-destructive: `plant_field` returns the input state before `createPlantingWorkOrder`. Other rejections are decision values returned before the seedbank/carryover mutation. The plant-back message is accurate except in the no-spray-order case (HC-01).

## Findings

HC-01 (stage 5) is the only defect; all other paths are specific, non-destructive and recoverable.

## Regression scenarios

- Positive: `PLANT_BACK_RESIDUE` -> state unchanged, retry after the interval succeeds.
- Negative: a rejection never posts a ledger entry.
