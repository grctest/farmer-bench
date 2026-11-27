# Stage 5 — The bouquet value-added option

Verdict: **Not functional**. `finishedGoodPriceCentsPerKg:145` prices only the five generic processing lines; there is no bouquet assembly, no packaging input consumption and no distinct bouquet finished good.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No bouquet tool/action |
| Reachable | Fail | No graded bunches to consume |
| Executed | Fail | No assembly handler |
| Effective | Fail | No bouquet lot minted |
| Observable and recoverable | Fail | No bouquet status |
| Settled and durable | Fail | No bouquet NAV or sale |
| Repeatable and economical | Fail | No repeated assembly |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Finished-good pricing is closed | `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg:145` | Returns price only for `processed_<known line>` | source-verified |
| Lines have no bouquet | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES:38` | cheese/butter/canning/freezing/curing only | source-verified |
| Batch processing consumes kg | `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch:503` | No bunch-plus-packaging recipe | source-verified |
| Design intent advertises bouquet | prompt §3.5 (committed) | Current source has no bouquet row | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No bouquet assembly argument.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No assembly handler.
4. **Engine mutation.** No bouquet finished good.
5. **Scheduler / Night caller.** No bouquet Night pass.
6. **Persisted state + invariants.** No bouquet batch seam.
7. **Observation / alert.** No bouquet readout.
8. **Ledger / NAV settlement.** No bouquet price/cash.
9. **Exact symbols / evidence class.** Source rows **source-verified**; prompt row **committed-artifact**.

## Findings

FGRD-03 (Critical). Fix: add a `bouquet` entry to `PROCESSING_LINES:38` with its own labour/packaging cost and `salePriceCentsPerKg`, consume graded bunches through `processValueAddedBatch:503`, and price through `finishedGoodPriceCentsPerKg:145` with no caller-supplied price. See `findings-and-fixes.md`.
