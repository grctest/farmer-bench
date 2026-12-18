# Stage 4 — Price multiplier

**Question:** does `supplyShockPriceMultiplier` re-quote the affected input,
and does it apply only to inputs rather than output commodities?

**Verdict: INPUTS YES, OUTPUTS NEVER.** The multiplier is live on the fertilizer,
diesel and fuel-burn paths. No crop, livestock or finished-good sale authority
consults it, so the "only inputs" half is true by construction and is exactly the
persona's missing half.

## Expected from the docs

- `lat.md/events-markets.md`: active multiplications stack, floored at 1; a past
  shortage cannot keep taxing quotes.
- `lat.md/marketing-channels.md`: the quote applies the shock multiplier to the
  catalog base price, then macro coupling, then supplier standing.
- `lat.md/enterprise-economics.md`: the sale paths resolve one settled lot value
  and caller prices cannot override it.

## What works (source-verified)

`src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier` multiplies
`record.priceMultiplier` for every record where `supplyShockAffectsProduct`
matches category (record category or an affected category) and optional product
filter, then floors at 1 and rounds to three decimals.

Live consumers:

| Consumer | Symbol | Effect |
|---|---|---|
| Input quote read | `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` (line ~83) | base × multiplier → macro → supplier standing |
| Input order | `src/farmbench/engine/input-market.ts#placeInputOrder` (line ~752) | same composition; the settled `unitPriceCents` is charged |
| Diesel quote | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` (line ~1436) | work-order fuel, refuel, TMR mixing, observation fuel |
| Shock read | `src/farmbench/engine/market-advice.ts#adviceTopicTruth` via `market-rhythm.ts#supplyShockReadContext` | multiplier resolution |

Caller chain for the order: dispatcher → `inputsToolEntries` (`order_input`) →
`placeInputOrder` → `supplyShockPriceMultiplier`; for the read:
dispatcher → `marketsToolEntries` (`get_input_market`) → `inputMarketQuote`.

## Fixed-seed probes (runtime-probed)

- Fertilizer (`fertilizer-n`) quote with the injected fertilizer record:
  `unitPriceCents 55 → 99`, `priceMultiplier 1.8`, `rationingPct 75`,
  `available` unchanged (900,000).
- `placeInputOrder` with 10 units: without shock
  `{unitPriceCents: 55, fulfilled: 9, cashDelta: -495}`; with shock
  `{unitPriceCents: 99, fulfilled: 9, cashDelta: -891}`.
- Diesel quote with a fuel record: `priceMultiplier 1.5`; on day 5 with both a
  fuel record and the seeded supplier shock: `unitPriceCents 225` =
  120 × 1.5 × 1.25.
- `dieselQuoteCentsPerL` inside a fuel shock: 180 c/L in the `v6.fuel` view.
- **Output side:** `get_market_prices` with and without two active records
  returns a byte-identical payload (corn 460). `supplyShockPriceMultiplier` has
  no caller in `src/farmbench/engine/markets.ts` or
  `src/farmbench/engine/market-sale-paths.ts`; `sellSpotLot` prices through
  `spotQuoteForLot`.

## Gaps

- **S5 (Medium):** the persona's sale-value edge does not exist. The catalog is
  input-only (`shocks.json` categories `fuel`, `fertilizer`, `parts`, `grid`,
  `bridge`, `broadband`), and every sale authority is shock-blind. The read tool
  discloses this (`salePriceEffect: 'none'`), which is honest but leaves the
  persona unable to adjust "which enterprises to sell and when" around shocks.
- **S8 (Medium):** the paid advice topic named `supply_shock` calls
  `supplyShockReadContext(records, clock)` with no category or product, so
  `priceMultiplier` is `undefined` and the reported truth is just the market
  price. Probe: `adviceTopicTruth(state,'supply_shock','corn').truth` is 460
  with and without an active fuel record.
- **S10 (Medium):** magnitude is the catalog literal, not severity-derived. See
  [03-shock-record.md](03-shock-record.md).
- **S16 (Low):** the crop-guide enterprise margin
  (`src/farmbench/catalog/economics.ts#cropEconomicIndicators`, called by
  `src/farmbench/tools/registry/observability.ts` line ~1741) prices seed and
  nitrogen at catalog base prices, so a live shock multiplier never reaches the
  margin an agent reads before choosing an enterprise.

## Fixes

1. If output shocks are intended: add commodity categories to the catalog and
   apply the same multiplier inside `spotQuoteForLot` /
   `settledLotPriceCents`, carrying an explicit `salePriceEffect` field so the
   readout cannot silently change basis (S5). Otherwise rename the persona and
   the prompt to "input-cost shock pricing" and stop advertising sale re-quotes.
2. Make the `supply_shock` advice topic resolve the subject crop's category (or
   return the active records) instead of a no-argument read (S8).
3. Feed the live input quote into the crop-guide margin, or label it
   `unshocked catalog estimate` (S16).
