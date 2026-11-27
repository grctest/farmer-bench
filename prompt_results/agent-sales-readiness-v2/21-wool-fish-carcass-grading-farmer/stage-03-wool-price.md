# Stage 3: Wool price

**Auditor question.** Is WOOL_CENTS_PER_LB actually applied to a settled payment?

## Design claim

The published 113c/lb wool rate should change cash, not only book value.

## Source-verified evidence

`engine/animal-enterprises.ts#WOOL_CENTS_PER_LB` (`:24`) is read at `:250-252` where `shearWool` writes `valueCents = qtyLb * 113 * gradeMultiplier(grade)`; the grade comes from `woolGradeForHerd` (`:34-42`: health ≥85 → A, ≥70 → B, else C). At sale, `tools/livestock/registry-livestock-sales.ts#lotQualityMultiplier` (`:514-535`) applies `gradeMultiplier(lot.grade)` to the catalog price inside `baseRevenueCents` (`:975-980`), and `postLedgerEntry` debits `cash`/`receivables` and credits `livestock_sales` (`:1155-1190`).

## Runtime / artifact evidence

Pure-helper probe: `WOOL_CENTS_PER_LB=113`; `gradeMultiplier(A)=1`, `(B)=0.9`, `(C)=0.72`. Catalog wool `base_price.amount_cents=113` — constant and catalog agree today.

## Verdict

**WORKS — the rate is on a real payment path via lot value and catalog quote. Residual risk is double-sourcing, not an inert constant.**

## Fix

Have `shearWool` read the catalog product price (or delete the constant) so a catalog reprice cannot create a phantom book gain/loss.

