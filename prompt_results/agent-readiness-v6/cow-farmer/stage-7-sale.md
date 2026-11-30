# Sale — cow farmer

**Verdict: Fully functional for technical settlement — economics unproven (COW-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `sell_product` (milk), `process_livestock` (beef-calf/cull-cow/graded-carcass), `send_to_processing`, live sell/auction/processor_delivery | all outlets registered | source-verified |
| Gate | unified `livestockSaleGate`, movement cert, standstill, processor capacity | every outlet | source-verified |
| Conversions | weight/head/lb integer integrity, unique ids | live | source-verified |
| Settlement | one-time cash/receivable, caller price ignored, receivable collection | engine quotes | source-verified |
| Economics | no cattle-only margin | COW-01 | committed-artifact |

## Trace

Milk and cattle outlets share the same gates and post once; weight/head/lb integrity holds. No persona profitability claim (COW-01).

## How to fix

Add cattle-only seed drivers.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — COW-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus`, `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`. Historical stage analysis above is retained; no runtime probe was run.
