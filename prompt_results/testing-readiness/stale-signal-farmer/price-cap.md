# Price cap

**Verdict: guarded.** An advice-led spot sale cannot move the engine quote by more than the published 100 basis points.

## Intent

`lat.md/marketing-channels.md#Advice-led spot decisions` publishes `ADVICE_SALE_PRICE_CAP_BPS` as the ceiling applied inside `sell_spot`; `lat.md/information-programs.md#Advice and rumours` frames advice as a noisy observation, not a price authority.

## Reality (source-verified)

- `src/farmbench/engine/market-advice.ts:68` — `ADVICE_SALE_PRICE_CAP_BPS = 100` (1%).
- `src/farmbench/engine/market-advice.ts:438-455` — `adviceSalePriceMultiplier`: returns `1` for non-`price` topics, non-finite/zero engine price, or non-finite/non-positive signal value; otherwise `drift = (value − enginePrice)/enginePrice`, `bounded = clamp(drift, −cap, cap)`, result rounded to 4 decimals.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` imports and applies the multiplier to the engine quote and echoes it in the ledger memo; the only caller input is an opaque `signalRef`.
- `src/farmbench/tools/registry/info-advice.ts` documents the same cap; the immediate read is `decisionUsable:false`.

## Observed

Source-verified: the cap is applied to the **engine quote**, not to a caller value. No end-to-end `sell_spot` session was run this pass, so no cash figure is claimed. The helper arithmetic was re-read at `:438-455` and is unchanged from the prior audit.

## Classification

**Guarded.** No silent price movement past 1% is available on the current path. Residual design note: the cap is a literal with no calibration-band entry (see `findings-and-fixes.md`).
