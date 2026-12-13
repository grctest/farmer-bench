# Stage 1 - Orientation

Trace `get_input_market`, `get_observation`, and inventory reads: are stock, quotes, supplier tiers, pending deliveries, ETAs, shocks, and seed shortages visible before planting?

Verdict: **Functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `get_input_market` registered once in `src/farmbench/tools/registry/markets.ts` (`markets.ts:1995-2065`), domain `markets`, phase `*`; inventory is readable through the standard storage/observation reads. | source-verified |
| Reachable | Pure read; no cash, inventory or enabling tool. | source-verified |
| Executed | Handler maps the catalog products through `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` (`market-input-quote.ts:65-229`) and returns `activeShocks`, `marketStatus`, `ignoredArgs` and `inputMarketExtras` (`markets.ts:2019-2060`). | source-verified |
| Effective | Every quote field is state-derived: `unitPriceCents` from base price x shock x macro x standing (`input-market.ts:119-143`; `market-input-quote.ts:88-140`), `available` from supplier standing and rationing (`:141-170`), `onHand`/`inTransit`/ETA from inventory and scheduled deliveries (`:183-228`). | source-verified |
| Observable | Per product: name, category, unit, supplier, delivery mode, base price and provenance, unit price, standing multiplier, price-shock flag, strike flag, macro coupling readout, bulk tiers, discount, `capUnits`, `onHand`, `inTransit`, ETA day/tick, available, rationing pct, substitutes, shock ids (`market-input-quote.ts:195-228`). | source-verified |
| Recoverable | Unknown ids never crash the read: quotes are per catalog product; declared filters the handler does not apply are echoed as `ignoredArgs` (`market-input-read.ts:11`, `markets.ts:2008-2010`). | source-verified |

## Trace

- `get_input_market` -> one quote per catalog product + active shocks + market rhythm/events.
- Supplier tiers and discounts: `bulk_discounts` per supplier policy, tier chosen from available quantity (`market-input-quote.ts:171-180`).
- Seed shortages: `available`, `rationingPct`, `substitutes`, `strikeExpected` and `shockIds` are visible before ordering.
- Pending deliveries: `inTransit` and the earliest ETA come from `state.scheduled` input-delivery rows (`:183-194`).
- Hidden state: the seeded strike/shock draws are previewed through flags (`strikeExpected`, `priceShockApplied`) using the same draw keys the order path uses, so the preview and the order agree for the same seed and day.
