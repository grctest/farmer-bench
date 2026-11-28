# Stage 6 — Competing helper

Design intent: check whether `gradeDiscountFromPriceCents` is dead code or reaches a live sale.

Current source: the helper is live at `src/farmbench/tools/registry/logistics.ts:1735-1739` as `canonicalGradeHaircutCents = gradeDiscountFromPriceCents(effectiveGrade, marketPriceCents, settlement.paidQuantityBu)`. The adjacent comment (`:1731-1734`) states the haircut is already embedded in the pre-certification price and the ticket line is printed from the raw quote; only separate dockages post to the ledger, so cash is never debited twice. The actual debit is via `qualityAdjustedPriceCents` at `market-sale-paths.ts:215`.

Verdict: **prior dead-code finding RESOLVED.** The competing helper now has a live caller and agrees numerically with the settlement helper (runtime probe, stage 3). The ticket line is informational by design to avoid double-counting; disclose that in docs. [source-verified + runtime-probed]
