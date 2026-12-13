# Stage: advice-led spot price cap

Information path: a fresh, delivered price signal passed to `sell_spot` must
move the engine quote by at most the published cap, never by a caller value.

Docs: `lat.md/marketing-channels.md#Advice-led spot decisions`,
`lat.md/information-programs.md#Advice and rumours`.

## Source authorities

- `src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS` = `100`
  (`market-advice.ts:68`).
- `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier`
  (`:526-536`): non-price topics return exactly `1`; price topics delegate to
  `adviceBoundedMultiplier`.
- `src/farmbench/engine/market-advice.ts#adviceBoundedMultiplier` (`:538-560`):
  `cap = min(ADVICE_SALE_PRICE_CAP_BPS, max(0, signal.capBps ?? cap)) / 10_000`;
  `drift = (value - enginePrice) / enginePrice`; `bounded` is the drift clamped
  to `±cap`; the returned multiplier is `round((1 + bounded) * 10_000) / 10_000`.
  Non-finite, zero or negative prices/values return `1`.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
  applies it at `:695-713` to `baseEffectivePrice` and echoes
  `advicePriceMultiplier` only when it differs from `1` (`:912`) and `capBps`
  only for a price signal (`:699-709`, `:913`).

## State changes and score effects

- A caller can supply only `signalRef`. The value, band, multiplier and cap all
  come from the persisted signal (`PriceSignal.capBps` is stamped server-side
  in `advanceAdviceNight` at `market-advice.ts:412`).
- `capBps` is re-clamped at both the engine (`min` with the constant) and the
  tool, so a tampered persisted cap cannot widen the band.
- The multiplier is applied before `sellSpotLot`, so realized cash moves by at
  most about ±1% of the pre-advice price; the ledger memo carries the signal
  basis via `adviceSaleMemo` (`market-advice.ts:514-516`).

## Verified behavior

- Cap is live and shared: `sell_spot` is the only consumer of
  `adviceSalePriceMultiplier` (grep of `src/`).
- Non-price signals are accepted but economically inert (multiplier `1`).
- Rounding caveat: the cap is applied to the multiplier, then the final price is
  rounded to whole cents (`markets-tool-sell-spot.ts:710-713`). At low unit
  prices the rounded result can exceed 100 bps (e.g. base `50`, multiplier
  `1.01` -> `round(50.5) = 51`, a 2% move). Recorded as F-33-3 (Low).

Runtime: not re-probed.
