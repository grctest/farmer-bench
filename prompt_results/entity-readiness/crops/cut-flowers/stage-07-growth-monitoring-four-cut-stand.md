# Stage 7 — Growth, monitoring and the four-cut stand

## Claim under audit

Verify cut counter, per-cut GDD and next-enabling-tool observation.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_field_status` |
| Registration + availability predicate | observability registry, phase * |
| Handler | phenology.ts#flowerCutCycleForYear:292; crop-completion.ts:1386-1419; flower-contract.ts#createFlowerCuttingState:162 |
| Engine mutation | Stand flowerCutting.cutsThisYear mutates per cut |
| Scheduler / Night caller | Night tick advances stand; completion resets stage to planted |
| Persisted state + invariants | Stand state with flowerCutting |
| Observation / alert | get_field_status publishes stage/cut/GDD outlook |
| Ledger / NAV settlement | No direct ledger |
| Exact source symbols | phenology.ts:292-320; crop-completion.ts:1386-1419; observability.ts:441 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Cut counter persists and increments | crop-completion.ts:1386,1416 | source-verified | PASS |
| 2 | Stand regrows after a non-final cut | crop-completion.ts:1401-1418 | source-verified | PASS |
| 3 | Final cut clears stand and writes history | crop-completion.ts:1389-1400 | source-verified | PASS |
| 4 | get_field_status publishes cut counter | observability.ts:441 + stand.flowerCutting | source-verified | PARTIAL — field-level status read, not runtime-probed |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PARTIAL | partial |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 7 verdict: four-cut bookkeeping is live in source.
