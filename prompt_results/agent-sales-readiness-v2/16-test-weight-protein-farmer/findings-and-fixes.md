# Findings and fixes — test weight and protein

All findings are **source-verified**; no runtime probe was run.

## F16-01 (High) — `harvestGrade` ignores protein
`src/farmbench/engine/harvest.ts:172-190` accepts only moisture and test weight. Protein affects grade solely via `maltingBarleyQuality` -> `maltingGrade` in `crop-completion.ts:1816-1823,2233`. **Fix:** correct doc/prompt wording to name both paths; do not add protein to `harvestGrade` (would double-count the malting factor).

## F16-02 (Medium) — `yieldPotential` is yield-only
`yield.ts:17-25` contains no quality fold; `yieldWithDailyQuality` (`:27-32`) is a separate multiplier. **Fix:** document the two-step chain in `lat.md/nutrient-herd-detail.md#Uptake shapes`.

## F16-03 (Medium) — Missing quality schedule / raw offers
No `get_grade_schedule` tool exists; `get_market_offers` (`observe.ts:1550-1581`) publishes unhaircut prices. **Fix:** add a read tool over `GRADE_DISCOUNTS` and use `spotQuoteForLot` for offers.

## F16-04 (Low) — Silent feed fallback
Missing `field.proteinInputs` sets `maltingFactor = 0.7`, grade `feed` (`crop-completion.ts:1824-1827`) with no rejection notice. **Fix:** emit an enabling-tool notice before settlement.

## Accepted / not defects
- Nitrogen-derived protein is persisted on the lot and reaches the quality factor (`crop-completion.ts:1806,2272-2274`).
- Caller prices are rejected; the graded quote is authoritative (`markets-tool-sell-spot.ts:187-199`; `markets.ts:838-856`).
