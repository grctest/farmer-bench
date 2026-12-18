# Gate 10 - Repeatable and economical

**Verdict: PARTIAL**

**Evidence class: source-verified structure; runtime not re-probed.**

A second recovery cycle reaches a terminal state for treatment, drying, repair and cull/remove chains without harness faults. The residue-failure chain does not: the lot has no terminal state (neither sale nor disposal), so capital and the NAV write-down persist indefinitely.

## Trace tuple

| Chain | First cycle | Second cycle | Terminal state | Harness fault? | Economic result | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Treat → wait withdrawal → sale | treatment recorded, sale blocked | a second course extends the longest withdrawal; no double-heal beyond cap | sold or culled | none | Withdrawal is the cost; generic treatment is free (M-05) | `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` | source-verified |
| Disease → recover | 14-day course, may clear | re-infection possible | disease cleared; clinical flag may stick (M-02) | none | Recovery possible without treatment but the flag is not | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` | source-verified |
| Spray → clean → spray | residue stamped | second load after clean changeover passes | compatible spray | none | 4,000c per clean; repeat clean charges again (L-05) | `src/farmbench/engine/sprayer-hygiene.ts#changeoverReason` | source-verified |
| Wear → repair → work | repair posts once | second repair after new wear posts a new job | machine back in service | none | Repair can be NAV-positive below 75% condition (M-03) | `src/farmbench/engine/machinery.ts#repairNetNavCents` | source-verified |
| Shop open → complete | job charged, machine down | second open on the same machine is accepted (M-04) | machine in service after the first completion | none | Paid twice for one downtime | `src/farmbench/engine/shop.ts#openRepairJob` | source-verified |
| Wet lot → dry → sell | batch charged once, grade repriced | a second dry is `ALREADY_DRY` | sold | none | Cost is real; wet history lost (L-03) | `src/farmbench/engine/drying.ts#dryGrainLot` | source-verified |
| Failed stand → replant → harvest | new stand at current fitness | one harvest per stand | harvested | none | Lost window is sunk | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` | source-verified |
| Partial cull → restock → sell | proportional write-down | replacement inherits stamps | sold | none | No value mint; replacement carries prior loss | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` | source-verified |
| Block establish → remove | structure NAV released as cash | re-establish blocked in the same year | removed | none | Salvage ≤ carried basis | `src/farmbench/engine/perennial-blocks.ts#removeBlock` | source-verified |
| Dead stock → dispose | one disposal clears one carcass | repeating pays again per carcass | clean | none | Fee per carcass; pre-paying with no death is wasted (L-06) | `src/farmbench/engine/care.ts#pairedDisposalClear` | source-verified |
| Residue failure → ? | failed result persisted | `run_residue_test` refuses (`alreadyTested`); processing consumes the lot (H-02) | **none** | none | Stranded capital (H-01) | `src/farmbench/tools/registry/food-safety-residue-lab.ts#runResidueTest` | source-verified |

## Technical support versus economics

- **Technical support:** sound. No exception, invariant failure or harness fault was found in the second-cycle paths; refusals are typed domain codes, not `HARNESS_ERROR`.
- **Economic viability:** mixed. Recovery is usually net-cost (withdrawal, drying, cleanout, disposal) and sometimes NAV-positive (repair below 75% condition). The residue-failure chain is economically terminal without being technically terminal, which is the worst combination: the run continues, but the asset can never settle.

## Why the verdict is not PASS

The gate asks for a second cycle that reaches a terminal state. For a lot carrying a persisted failed residue result that is not true on any product without a dedicated disposal tool. The exact fix is in `findings-and-fixes.md` (H-01).
