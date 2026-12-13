# Stage 7 - Caller-price rejection

Question: does a forged caller-supplied price get rejected in favour of the engine-derived quote?

## Verdict

Fully functional on the spot sale (`CALLER_PRICING_IGNORED`), with a residual unit-mismatch hole in the settlement quote (NEW-01).

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Spot tool rejects caller price args | `markets-tool-sell-spot.ts:249-260`: `attemptedSpotPriceArgs` -> `INVALID_SALE` with `rejectionCode: 'CALLER_PRICING_IGNORED'` | source-verified | Pass |
| Engine settlement rejects caller price | `markets.ts#sellSpotLot` (1015-1038): caller price settles only when `priceIsStateDerived` and the grade is not `sample`; otherwise the authoritative quote is used | source-verified | Pass |
| No authoritative quote | Throws `UNPRICED_CROP: ... caller price cannot settle a sale` (1026-1030) | source-verified | Pass |
| Sample grade always engine-priced | 1035-1038 | source-verified | Pass |
| Elevator settlement ignores caller price | `settle_elevator` echoes `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` in `ignoredArgs` (documented in `tool-catalog.md`) | source-verified | Pass |
| Booked-unit mismatch fails closed before cash | `marketPriceForLot` does (returns 0), but `spotQuoteForLot` only blocks ornamental/flower lots (`market-sale-paths.ts#bushelOnlyLotBlock` 283-304) and otherwise prices by the crop quote regardless of the lot unit | source-verified | **Fail - NEW-01** |
| Quote unit reflects catalog unit | `marketPriceUnit` (324-336) reads profile.unit, then `MARKET_PRICE_UNITS`, else `bu`; potato (cwt) and sugar beet (t) catalog units are not carried into the profile | source-verified | **Fail - F01-5** |

## Trace

The spot tool is strict: any caller-supplied price-like argument is refused outright rather than silently ignored, and the engine's `sellSpotLot` independently refuses to let a caller price settle unless it is marked state-derived and the lot is not sample grade. The remaining weakness is unit identity. `bushelOnlyLotBlock` recognises only flower/ornamental lots, so a root-crop lot booked in `cwt` or `t` is not stopped by the unit gate; it settles `quantity × per-unit quote`. That is numerically correct only while the catalog quote and the booked unit agree (potato price is per cwt, sugar beet per ton), which the profile does not record - `marketPriceUnit` still says `bu` for both. The fail-closed helper and the settlement basis therefore disagree about units for exactly the crops that use weight units.

## Findings

- **NEW-01 (Medium)** - settlement quote does not fail closed on booked-unit mismatch.
- **F01-5 (Low)** - `marketPriceUnit` ignores the catalog base-price unit for root crops.
- **F01-4 (Low)** - `marketPriceForLot` returns a bare 0 on the mismatch.

See [findings-and-fixes.md](./findings-and-fixes.md).
