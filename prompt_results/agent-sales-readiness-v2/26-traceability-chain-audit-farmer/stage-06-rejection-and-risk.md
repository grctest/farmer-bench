# Stage 6: Rejection and risk

**Auditor question.** Under --seed 1, compare a fully traced lot and an untraced lot; rejection and cash must differ.

## Design claim

A traced lot should be accepted more often and realize more cash.

## Source-verified evidence

Traced lots skip the 20% foreign-matter draw (`food-safety.ts:126,157`); untraced lots may be blocked outright when the product is in `RESIDUE_TESTED_PRODUCTS` (`registry-livestock-sales.ts:598-609`). A failed test posts a 30,000c fine and docks buyer standing by 10 at `registry-livestock-sales.ts:615-690`. Cash thus diverges through acceptance, fines and standing.

## Runtime / artifact evidence

No seed-1 traced-vs-untraced dispatcher comparison was run; the committed counterfactual for this lens is a verification-credit injection, not lineage (stage 8).

## Verdict

**PARTIAL — mechanism is real in source; persona-specific fixed-seed evidence is absent.**

## Fix

Add a traced/untraced lot scenario under a seed where the foreign-matter draw separates the arms.

