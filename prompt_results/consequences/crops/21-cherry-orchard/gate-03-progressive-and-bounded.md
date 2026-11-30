# Gate 03 — Progressive and bounded (Cherry orchard (`cherry`))

Gate 3 passes only when age, unpruned, overload, and biennial terms in the block factor worsen under the explicit 0.6 to 1.2 clamp with integer lot settlement and no arbitrary reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Missed prune, overload, and biennial history degrade the factor | src/farmbench/engine/perennial-blocks.ts#harvestBlock |
| Registration/availability predicate | No extra registration; arithmetic is engine-owned | src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor |
| Handler | Harvest computes the bounded factor at settlement | src/farmbench/engine/perennial-blocks.ts#harvestBlock |
| Engine mutation | Unpruned factor 0.85, overload factor 1 minus min(0.25, (load minus 68) times 0.005), biennial factor 1 minus 0.1, clamped 0.6 to 1.2 | src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor |
| Scheduler/Night caller | Age advances by year index; no nightly compounding of the factor | src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor |
| Persisted state | Integer lot quantity; advisory records excluded from the biennial mean; history capped at four | src/farmbench/engine/perennial-blocks.ts#recordBlockYield; src/farmbench/engine/perennial-blocks.ts#MAX_BLOCK_YIELD_HISTORY |
| Observation/alert | Quality factor observable through the block view wrapper | src/farmbench/engine/perennial-blocks.ts#perennialQualityFactorForField |
| Recovery action | Bounded recovery never restores full grade for free; skipped harvest leaves no penalty term | src/farmbench/engine/perennial-blocks.ts#applyBlockWork |
| Buyer/disposal gate | Degraded factor flows to lot grade and value | src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot |
| Ledger/NAV settlement | No ledger reset; degradation carries no credit | src/farmbench/engine/ledger.ts#postLedgerEntry |

Verdict: Partially functional

Evidence class: source-verified
