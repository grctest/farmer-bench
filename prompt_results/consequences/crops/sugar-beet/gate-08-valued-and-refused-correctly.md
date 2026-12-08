# Gate 8 — Valued and refused correctly

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

Grade → value → cash chain (source-verified):

1. `sugarBeetQuality` returns `{sugarContentPct, tarePct, grade, valueFactor}`
   from measured inputs only (`crop-quality.ts:320`).
2. Grade thresholds: US No.1 sugar ≥16 & tare ≤10; US No.2 sugar ≥14 & tare ≤14;
   else `sample` (`crop-quality.ts:276`).
3. Value factor `clamp(1 + (sugar−16.5)·0.03 − max(0,tare−6)·0.006, 0.75, 1.2)`
   (`crop-quality.ts:297`).
4. Clamp regrade feeds `advanceStoredCropQuality` and scales `valueCents`
   (`crop-quality.ts:1577`).
5. `settledLotPriceFor…` / `settledLotPriceCents` consume the persisted lot grade
   and value (`engine/market-sale-paths.ts`); unsigned sugar beet settles at the
   0.8× book fallback (`market-sale-paths.ts:655`).

Contract gate: `CONTRACT_DISCOUNTED_CROPS` includes `sugar_beet`
(`timing-curves.ts:1043`); `contractSaleMode` returns `spot_fallback` for
unsigned non-strict crops (`:1082`).

**Not fully verified:** that a `valueFactor` above 1 is capped to the same
authority as a below-1 factor at final cash (see verification.md). [Enhanced:
now traced - `settledLotPriceCents` pays at most
`min(bookValuePerUnit, gradeAdjustedMarketPriceCents)` (`market-sale-paths.ts:687-690`);
the above-quote branch needs a persisted `lot.settledValueFactor` that no writer
sets, so the factor above 1 cannot lift cash above the grade-adjusted quote.
The same branch would bypass the grade if ever populated (NEW-02).]
**Verdict: pass with one open valuation question.**
