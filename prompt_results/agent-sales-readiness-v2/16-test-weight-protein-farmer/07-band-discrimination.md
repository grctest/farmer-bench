# Stage 7 — Band discrimination

**Question:** under `--seed 1`, compare a low-protein and high-protein lot; the
price gap must be real.

## What the source shows

- **High test weight** (≥58 lb) grades `US No. 1` (0% haircut); **light test
  weight** (<54 lb) grades `light test weight` (8%); **US No. 2** is 2%. So test
  weight moves the settled price directly.
- **Low protein** in a malting-candidate lot: `maltingBarleyQuality` rejects to
  `feed` (grade discount 0.12) and the value factor is 0.65-0.8, applied as a cap
  below the quote → lower payable.
- **High protein inside the band** (9-12.5%): accepted `malting`, value factor
  up to 1.08, but at spot the quote caps it → no premium unless a malting
  contract settles 150 c/bu extra.
- **Out-of-band high protein** (>12.5%) is rejected to feed just like low protein.
- The draws are deterministic per seed, and the protein math is a pure function
  of the recorded N program, so the outcome is reproducible.
- No committed `--seed 1` artifact compares the lots; no targeted probe was run
  here.

## Verdict

**Works for the discount direction, gap for the premium (F1).** The low-vs-high
comparison is only real when the high lot is inside the malting band *and* has a
contract; otherwise both bands pay the same spot quote.

## Evidence

Source-verified: `engine/harvest.ts#harvestGrade`,
`engine/crop-quality.ts#maltingBarleyQuality`,
`engine/market-sale-paths.ts#settledLotPriceCents`,
`engine/specialty-contracts.ts#maltingBarleySettlementCents`.
