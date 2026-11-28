# Stage 6 — Ticket reconciliation

Design intent: `buildSettlementTicket` must deduct shrink weight and drying cents from the amount actually paid.

Current source: `buildSettlementTicket` is exported at `engine/elevator.ts:871` (also wrapped at `:281,1202`). Registry callers: `logistics.ts:824,1838` and `community.ts:572,915`, with shrink/fee inputs computed immediately before (stages 5). `settledLotPriceCents` (`market-sale-paths.ts:205-290`) resolves the per-unit price; `market-sale-paths.ts:215` applies the grade haircut, and `markets.ts:838-910` posts the resulting cash/receivable. The logistics ticket also prints `canonicalGradeHaircutCents` (`logistics.ts:1735-1739`) and a moisture preview (`:1756-1763`), labelled as preview-only.

Verdict: **works.** Shrink and drying are deducted on the live ticket; the moisture preview line is informational and now disclosed. [source-verified]
