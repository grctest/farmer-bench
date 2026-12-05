# 05 — Price path link (prompt §3.5)

Question: does `stepMarketPrices` produce the close that the forecast is
supposed to predict? **Evidence: source-verified. A real close exists; the
forecast is scored against a replay that can diverge from it.**

- Live close: `engine/markets.ts:467#stepMarketPrices` — `evening`-only,
  `lastClose`-idempotent, mean-reverting log deviation with seasonal target
  (`:500-533`); live caller `createMarketSystem`
  (`engine/market-system.ts:339-345`) in the standard tick. Post-step,
  `market-system.ts:367-381` overlays a bounded `price_spike` event bump on
  `pricesCents`; market-rhythm reports also step prices on their days
  (`engine/market-rhythm.ts#advanceMarketRhythmNight`, finance-system caller).
- Forecast "actual": `engine/marketing-plan.ts:56#marketClosesForDay`
  replays from `createMarketState()` (**default profiles/bases**) stepping
  every day to the target — it does **not** use:
  (a) the run's catalog base prices (`createMarketState` accepts overrides,
  `:384`, but the replay passes none);
  (b) the price-spike overlay; (c) market-rhythm report steps;
  (d) any persisted close history (none exists — `MarketState` keeps only
  `lastClose`, `markets.ts:54`).
- Sale price ≠ forecast target anyway: `sell_spot` settles at
  grade/standing/certification-adjusted `effectivePrice`
  (`markets-tool-sell-spot.ts:618-635`) net of drying/shrink/friction — the
  forecast predicts the *raw* close (§3.5 wording), so even a perfect
  forecast of the raw close is scored against a different number than the
  agent received.

**Works.** Deterministic seeded close; replay is bit-identical to a
default-profile live run with no spikes/reports.
**Broken link.** In any run where catalog bases differ from defaults or a
spike/report day intervenes, scored "actual" ≠ traded close (F-07-1 High).
This is the load-bearing correctness finding of this audit.
