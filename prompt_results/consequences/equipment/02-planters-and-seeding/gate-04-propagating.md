# Gate 4 - Propagating

| Trace field | Evidence |
|---|---|
| Public tool/action | one planter across multiple orders; two planters on one tractor |
| Engine | `machinery-system.ts` paired-unit gating (`brokenUnit`), `workingMachineId`; shared seed inventory; shared crew/machine capacity (`scheduler/capacity.ts#capacityResourcesForState`). |
| Spread path | a broken planter pauses the tractor's order; a thin stand propagates into later spray/harvest windows and the rotation history; contaminated seed reaches the stand and the graded lot. |
| Persistence | stand, seed-lot identity on the lot (`latestCompletedPlantOrder` resolves the newest planting). |
| Observation | work-order pause and `SEED_INVENTORY_SHORTAGE` alerts. |
| Recovery | repair/resume; buy clean seed. |
| Buyer/disposal gate | lot provenance + quality gate. |
| Ledger/NAV | repair and seed cash once. |
| Exact source symbol | `machinery-system.ts#createMachinerySystem`; `crop-completion.ts#latestCompletedPlantOrder` |
| Evidence class | source-verified |

**Verdict: PASS.**
