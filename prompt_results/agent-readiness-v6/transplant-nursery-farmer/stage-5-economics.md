# Stage 5 — Economics

Verdict: **Not verifiable** from source alone.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `raise_transplants` and `plant_transplants` are single registrations (source-verified) |
| Reachable | Pass | Cash prerequisite, nursery field and bound work order all enforced (source-verified) |
| Executed | Pass | Ledger posts the plug cost (`seed` debit / `cash` credit) and the crop sale settles through `sell_spot`/`sell_direct` (source-verified) |
| Effective | Pass | Per-cell costs 8–15 cents; establishment bonus 1.5–2.5% (`TRANSPLANT_CROPS`) (source-verified) |
| Observable/recoverable | Pass | `batchId`, `costCents`, `workOrderId` disclosed (source-verified) |
| Settled/durable | Pass | Bonus spent once, batch consumed once, invariant bounds the bonus (source-verified) |
| Repeatable/economical | Not verifiable | No fixed-seed 365-day run; plug cost, labour and lost-batch risk were not reconciled to a second sale |

## Trace

`raiseTransplants` books `cells * costPerCellCents` as a `seed` expense and reduces cash (`transplants.ts:169-183`). The hand-off converts cells to `seedUnits` through `createPlantingWorkOrder`, so plug cost is also the seed input — no separate seed charge, but no separate labour charge either. `crop-completion.ts:913` applies the establishment bonus to the crop stand, and the resulting graded lot sells through the normal market tools. Source arithmetic gives a 1.5–2.5% establishment bonus against 8–15 cents/cell, but whether two cycles pay back under a fixed seed cannot be established without a run. No runtime probe was run; no profitability claim is made.
