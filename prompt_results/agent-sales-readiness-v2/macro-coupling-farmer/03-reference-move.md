# 03 — Reference move (prompt §3.3)

Question: does `commodityReferenceMovePct` compute a seeded move from the
actual evening close? **Evidence: source-verified.**

- Symbol: `engine/input-market.ts:82#commodityReferenceMovePct` —
  `((marketPriceCents - profileBaseCents)/profileBaseCents)*100`, guards
  non-finite/non-positive ⇒ 0.
- Live callers (all corn-only):
  `placeInputOrder:749-752` (`state.market.pricesCents['corn']` vs
  `priceProfiles['corn'].basePriceCents`);
  `get_input_market` handler `tools/registry/markets.ts:1694-1697` (same
  derivation ⇒ quote/order parity on this leg);
  `engine/machinery.ts:1351-1354#dieselQuoteCentsPerL` (same).
- "Evening close": `state.market.pricesCents` is written by
  `stepMarketPrices` (`engine/markets.ts:467`) which returns state unchanged
  except on `phase==='evening'` and is idempotent via `lastClose` (`:480-483`);
  live caller `createMarketSystem` (`engine/market-system.ts:339-345`).
  Intraday reads therefore use the *prior* evening close — correct, but the
  move is a stale-by-one-phase snapshot, and a `price_spike` event overlay
  (`market-system.ts:367-381`) is included in `pricesCents` after the step,
  so on spike days the "move" contains the bounded event bump, not a pure
  close deviation.
- Seeded: the close itself is seeded (`markets` stream, common+crop shocks,
  `:486-533`); the move is a pure function of that persisted close — replay
  and live reads agree.
- Baseline: profile `basePriceCents` (catalog-fed in live runs, default corn
  500 in `BASE_PRICES_CENTS:202`), **not** the FSA calibrated reference
  (see 05).

**Works.** Real, seeded, close-derived move with full caller parity.
**Gaps.** Single corn reference for all four indexes (F-06-4); spike overlay
contamination is undocumented at the quote surface.
