# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** Both malting outlets fold the settlement into the per-unit price handed to `sellSpotLot`, so the premium/discount reaches cash and consumes the lot (`logistics.ts:1828-1848`; `markets-specialty.ts:1520-1540`).
- **source-verified** The harvest stamps the malting/feed grade from real nitrogen-derived protein, moisture, germination and DON risk, so a season's fertility decisions change the settlement.
- **committed-artifact** `lat.md/compliance-trade.md#Specialty contracts and identity preservation` documents the malting branch; the lifecycle lens `saleLens('40-malting-barley-settlement-farmer', 'lot grade to sale price', {grade:'US No. 1'}, {grade:'sample'}, ['malting-grade','feed-grade'])` exists (`lifecycle-drivers-environmental.ts:1385-1392`).

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session; the cash delta is derived from the formulas.
- **source-verified** The elevator outlet's weaker spec check means the same lot can produce different evidence in different outlets.

Verdict: real cash, real quality driver, inconsistent gate coverage.
