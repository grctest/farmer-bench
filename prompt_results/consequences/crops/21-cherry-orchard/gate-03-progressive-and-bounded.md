# Gate 03 — Progressive and bounded (cherry)

Age, unpruned, overload, frost-injury, and biennial terms degrade the block factor under an explicit 0.6-1.2 clamp with integer lot settlement and no arbitrary reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action and schema | Thin accepts 0-100 load; overload above 68 degrades rather than rejects | `src/farmbench/engine/perennial-blocks.ts#thinFruit` validation then factor penalty |
| Registration/availability predicate | Late-window care rejects; degradation applies through the factor, not the gate | `src/farmbench/engine/perennial-blocks.ts#inWindow` plus `#perennialBlockFactor` |
| Handler | Harvest computes quality factor, training-system yield factor, integer pounds, grade | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` |
| Engine mutation | Factor: age base, x0.85 unpruned, overload `1-min(0.25,(load-68)x0.005)`, frost drag, biennial 0.1 | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` |
| Scheduler/Night caller | Deterministic seeded noise `0.97+u*0.03` keeps runs reproducible within bounds | `src/farmbench/core/rng.ts#rngPhaseCoordinate`, `#uniform` |
| Persisted state | History capped at 4 entries; advisory and skipped entries excluded from the biennial mean | `src/farmbench/engine/perennial-blocks.ts#MAX_BLOCK_YIELD_HISTORY`, `#recordBlockYield` |
| Observation/alert | Grade bands (No.1 at 0.85, No.2 at 0.7, sample below) disclose the degraded outcome | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` grade bands |
| Recovery action | Paid prune restores the pruned term and clears frost drag; history is never rewritten | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#perennialBlockFactor` |
| Buyer/disposal gate | Grade factors 1 / 0.85 / 0.65 scale value; sample grade refuses at every outlet | `src/farmbench/engine/perennial-blocks.ts#FRUIT_REFUSED_GRADES` |
| Ledger/NAV settlement | Lot quantity rounded to integer pounds with minimum 1; value is safe-integer checked at sale | `src/farmbench/engine/perennial-blocks.ts#harvestBlock`, `#sellPerennialFruitLot` |

Verdict: Fully functional
Evidence class: source-verified.
