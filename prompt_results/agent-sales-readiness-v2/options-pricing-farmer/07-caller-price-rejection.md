# Stage 7 — Caller-price rejection

**Question:** is a caller-supplied premium or mark rejected in favour of the
engine-derived quote?

## What the source shows

- `open_option` builds `ignoredArgs` from `IGNORED_SALE_PRICE_ARGS` plus
  `floorPriceCentsPerUnit`, `volatilityPct` and `exercise`, reporting each when
  supplied. The premium is computed by `openOptionPosition` from the engine
  close; no caller premium key is read.
- `settle_option` reports `underlyingPriceCents` and `exercise` in `ignoredArgs`
  and computes both from state.
- `exchangeFeeCents` is derived from engine notional, not a caller value.

## Verdict

**Works.** Caller marks, volatility and exercise flags are echoed, never applied.

## Evidence

Source-verified: `tools/registry/advanced-systems.ts` (`open_option`,
`settle_option`).
