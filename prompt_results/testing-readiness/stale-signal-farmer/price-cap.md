# Price cap

**Verdict: guarded.** An advice-led spot sale cannot move the engine quote by more than the published 100 basis points.

## Intent

`lat.md/marketing-channels.md#Advice-led spot decisions` publishes `ADVICE_SALE_PRICE_CAP_BPS` as the ceiling applied inside `sell_spot`, and says non-price topics return a multiplier of 1. `lat.md/information-programs.md#Advice and rumours` frames advice as a noisy observation, not a price authority.

## Reality (source-verified)

- `src/farmbench/engine/market-advice.ts:68` — `ADVICE_SALE_PRICE_CAP_BPS = 100` (1%).
- `src/farmbench/engine/market-advice.ts:438-455` — `adviceSalePriceMultiplier`: returns 1 for non-`price` topics, non-finite/zero engine price, or non-finite/non-positive signal value; otherwise `drift = (value - enginePrice)/enginePrice`, `bounded = clamp(drift, -cap, cap)`, result rounded to 4 decimals.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts:40-43` imports `adviceSaleDecision`, `adviceSaleMemo`, `adviceSalePriceMultiplier`; `:129-147` resolves the caller's `signalRef` and rejects `UNKNOWN_ID`/`STALE_ADVICE` before any ledger write; `:568-575` multiplies `baseEffectivePrice` by the advice multiplier; `:759` echoes `advicePriceMultiplier` when != 1; `:148-155` adds the signal memo to the ledger entry.
- `src/farmbench/tools/registry/info-advice.ts:239` documents the same cap on the read tool; the immediate read is explicitly `decisionUsable:false` (`:598`).

## Observed

Source-verified: the cap is applied to the **engine quote**, not to a caller value; the only caller input is an opaque `signalRef`. No runtime probe of a full `sell_spot` session was run, so no end-to-end cash number is claimed here. Helper arithmetic in `adviceSalePriceMultiplier` was source-traced (no runtime probe of this specific helper was captured after the transient node_modules failures).

## Classification

**Guarded.** Silent price movement past 1% is not available on the current path. Residual design note: the cap is a literal constant with no calibration-table entry, so a future price regime change can exceed 1% economics without a published band check.
