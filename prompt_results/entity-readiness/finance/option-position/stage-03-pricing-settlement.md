# Stage 3 - Pricing and settlement math

Verdict: **Partial** (source-verified). Premium, exercise and settlement are engine-derived in integer cents, but the mark value of an open position is not part of NAV and a long position cannot be closed at its mark.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Premium from engine quote | `src/farmbench/engine/options.ts#optionPremiumCentsPerUnit`, `#quoteOptionPremiumCents` | source-verified | Pass |
| Exercise decision from underlying | `#shouldExerciseOption` (long only, moneyness) and `#optionInTheMoney` | source-verified | Pass |
| Settlement math | `#settleOptionPosition`: exercised long gets intrinsic; expired long reports the premium loss; short gets premium + intrinsic (or keeps premium on expiry) | source-verified | Pass |
| Cash flow conversion | `#optionSettlementCashFlowCents` avoids paying premium twice and releases short margin | source-verified | Pass |
| Nightly mark persisted | `#optionNightMark` -> `src/farmbench/engine/market-system.ts#markOptionsToMarket` (`pnlCents`, `marginFloorCents`) | source-verified | Pass |
| Mark value counted in NAV | `src/farmbench/engine/scoring.ts#collectRawSums` adds only `futuresMarginAssetCents`; no option mark value or short liability bucket exists | source-verified | **Fail** |
| Sell-to-close / realise time value | only `open_option` and `settle_option` exist; `settle_option` exercises a long at intrinsic or lets it expire | source-verified | **Fail** |
| Rational exercise accounts for time value | `#shouldExerciseOption` checks only moneyness, despite its "rational holder" doc, so early exercise destroys remaining time value | source-verified | **Fail** |

## Trace

`open_option` -> position -> Night `markOptionsToMarket` + `postOptionMarginCalls` -> expiry auto-settlement in `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` -> ledger -> `computeNav`.

## Findings

- `OP-1` (Medium): open option value/liability missing from NAV.
- `OP-2` (Medium): no sell-to-close; early exercise forfeits time value without a warning.
