# Stage 5: Residue coupling

**Auditor question.** Call residueTestOutcome through the public sale surface; does lineage affect the outcome?

## Design claim

A traced lot should face lower foreign-matter risk than an untraced one.

## Source-verified evidence

**Stale cited path:** `residueTestOutcome` is defined in `engine/food-safety.ts:132-190`, not `tools/livestock/registry-livestock-sales.ts`. The live sale path uses `residueTestAcrossLots` (`food-safety.ts:240-270`), called at `registry-livestock-sales.ts:631` and `tools/registry/markets.ts:752`, and passes `traceable: traceabilityComplete(lot)`. `UNTRACEABLE_FOREIGN_MATTER_RISK=0.2` (`food-safety.ts:126`) is applied only when `traceable===false` (`:157-158`). A public residue-lab tool also calls `residueTestOutcome` directly (`tools/registry/food-safety-residue-lab.ts:142`).

## Runtime / artifact evidence

Source-verified; no residue draw was dispatcher-observed in this audit.

## Verdict

**WORKS for coupling; finding recorded for the stale symbol location in the prompt.**

## Fix

Correct the citation to `engine/food-safety.ts#residueTestOutcome`; no code fix needed for coupling.

