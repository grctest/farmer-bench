# Booked versus realized

Settled cash is capped by the graded market quote; a booked lot value cannot mint value above the quote.

- **S** `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`:205`) computes `gradeAdjustedMarketPriceCents` from the market quote and grade, then takes the **lower** of the lot's booked value per unit and the graded quote (`:266–270`); a sample grade cannot be upgraded by caller price (`markets.ts:850–856`).
- **R** probe: `marketPriceCentsPerUnit:1000`, `grade:'sample'`, `valueCents:500000`, `quantity:100` → `priceCentsPerUnit:850`, `gradeAdjustedMarketPriceCents:850`, `grade:'sample'`, `source:'lot-value'`. The booked 5,000¢/unit value was reduced to the graded 850¢/unit payable price.
- **S** `src/farmbench/engine/scoring.ts#scoreFarmRun` values held inventory from the same lot/quality state; a downgrade therefore removes both cash at sale and terminal NAV, not merely an observation field. `lat.md/scoring.md#NAV and outcomes` documents the dual basis.
- **R** no full-season booked-vs-settled cash ledger comparison was run in this pass; the price-cap result is a direct helper probe, not a claimed season outcome.

Verdict: the booked/realized gap is explained by grade, moisture and quantity truth and favours the engine quote; finding SR-4 (Low): document the `source:'lot-value'` label so agents do not read it as "booked value paid".
