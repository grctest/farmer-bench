# Findings and fixes - supply-shock-pricing farmer

Ranked Critical / High / Medium / Low. All findings are source-verified; no runtime probes were run. Line numbers are from this checkout.

Summary: Critical 0 / High 0 / Medium 3 (SS-1, SS-2, SS-3) / Low 4 (SS-4, SS-5, NEW-01, SS-6).

## SS-1

- **Severity: Medium**
- **Title: output-commodity supply shocks do not exist**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/state/advanced-systems-state.ts:329-342` (category union has no crop/output member), `src/farmbench/catalog/data/supply-shocks/shocks.json` (all shocks input/infrastructure), `src/farmbench/engine/market-rhythm.ts#supplyShockReadContext:337-372` (`salePriceEffect: 'none'`), `src/farmbench/engine/markets.ts#spotQuoteForLot`.
- **Why it matters:** the lens is "input-side supply shocks re-quote fuel and fertilizer while output-commodity shocks may be absent", and the absent half is the sale-value edge: no sale quote consults shock records, so an agent cannot profit from a commodity shock because none exists.
- **Exact fix:** either (a) add an output/commodity category with catalog entries and apply `supplyShockPriceMultiplier` in the canonical sale-price reader (`counterpartySalePriceCents`/`settledLotPriceCents`) so every outlet agrees, or (b) state the input-only design in `lat.md/events-markets.md` and treat the lens as input-cost only.
- **Positive regression:** a seeded corn-commodity shock raises the `sell_spot` quote and settled cash for the same lot.
- **Negative regression:** with no shock the sale quote is byte-identical to today.

## SS-2

- **Severity: Medium**
- **Title: record `severity` never affects price or rationing**
- **Evidence class: source-verified**
- **Location:** `supply-shocks.ts:57-61` (stored), `:112-123` (multiplier ignores it), `:141-156` (rationing ignores it); no caller passes `severityOverride` (`:310-326`).
- **Why it matters:** severity is exposed as shock magnitude but prices nothing, so an agent reading it is misled.
- **Exact fix:** either calibrate `definition.severity` into the multiplier/cap (e.g. `1 + (priceMultiplier - 1) * severity`, cap scaled *down* as severity rises) or delete `severityOverride` and document severity as display-only. If folded in, severity 1 must reproduce today's quote and severity 0 must not loosen rationing.
- **Positive regression:** two records of the same definition with different severity quote differently (higher severity never cheaper or looser).
- **Negative regression:** severity 1 reproduces today's quote exactly.

## SS-3

- **Severity: Medium**
- **Title: persisted input stock is never depleted by purchases**
- **Evidence class: source-verified**
- **Location:** `input-market.ts:676-680` (reads `state.extendedSystems.inputMarket.stock`), `market-input-quote.ts:140-144` (reads it); no write on the order path (`input-market.ts:906-1022`).
- **Why it matters:** rationing/stock-out is not a real inventory constraint; repeated orders always see the same stock, so scarcity cannot compound.
- **Exact fix:** make the stock per product or category, then write `stock - fulfillable` after each order and update both readers; keep the default `MAX_SAFE_INTEGER` cap behaviour.
- **Positive regression:** two large orders of the same product show a partial fill then a stock-out while another product is unaffected.
- **Negative regression:** with the default cap nothing changes.

## SS-4

- **Severity: Low**
- **Title: annual shock roll is keyed to day 1 regardless of the run start day**
- **Evidence class: source-verified**
- **Location:** `supply-shocks.ts:288-300` (roll invoked with `day: 1`), `:246-253` (`absoluteDay(yearIndex, day)`).
- **Why it matters:** a mid-year-start run still receives a full year of shock odds - deterministic but undocumented.
- **Exact fix:** document the convention, or pass `clock.day` into the roll key.
- **Positive regression:** a day-200 start produces a different, documented draw set than a day-1 start.
- **Negative regression:** a day-1 start is unchanged.

## SS-5

- **Severity: Low**
- **Title: supplier price-shock coverage is fuel-only**
- **Evidence class: source-verified**
- **Location:** `catalog/data/products/manifest.json` (`fuel_terminal.price_shock_events: true`; fertilizer/chemical `null`); constants `input-market.ts:86,89`.
- **Why it matters:** the fertilizer half of the persona relies only on catalog shocks, never on the supplier's own seeded price shock.
- **Exact fix:** set `price_shock_events` on the fertilizer/chemical supplier policies if intended; note the draw is per supplier/year/day so all of that supplier's products share it.
- **Positive regression:** a seeded fertilizer order can re-quote upward.
- **Negative regression:** other suppliers are unchanged.

## NEW-01

- **Severity: Low**
- **Title: the shock duration draw omits the shock id, so same-day shocks share one draw**
- **Evidence class: source-verified**
- **Location:** `supply-shocks.ts:33-45` (`uniform(seed,'supply.shocks', absoluteDay(...), 'duration', 0)`) versus the annual roll key which includes the definition id (`:246-253`).
- **Why it matters:** every shock created the same day draws the same uniform for its duration (scaled only by its own band), correlating unrelated shocks and making a multi-shock day non-reproducible from the definition list alone.
- **Exact fix:** include the definition id in the coordinate (`'duration-<id>'`) and note that existing durations re-roll.
- **Positive regression:** two same-day shocks get independent durations within their own bands.
- **Negative regression:** a single shock's duration stays stable for a fixed seed.

## SS-6

- **Severity: Low**
- **Title: dead `inputMarket.reputation` state field**
- **Evidence class: source-verified**
- **Location:** `engine/state/types.ts:324-327` declares `inputMarket?: {stock: number; reputation: number}`; grep finds no reader of `inputMarket.reputation` (supplier standing moved to the reputation graph).
- **Why it matters:** a persisted field that nothing reads is misleading state and can drift from the real supplier standing.
- **Exact fix:** delete the field (with a migration-tolerant read) or document it as legacy, and point readers at `getInputSupplierReputationScore`.
- **Positive regression:** a state carrying the legacy field still loads and the supplier standing read comes from the reputation graph.
- **Negative regression:** removing the field changes no canonical hash for states that never carried it.
