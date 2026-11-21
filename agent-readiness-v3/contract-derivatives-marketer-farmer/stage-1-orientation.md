# Stage 1 — Orientation

**Question:** can the agent see offers, pricing variants and margin state before it commits to a contract, and does it know which tools open the marketing loop?

## Intended behavior (design docs)

`lat.md/tools.md#Observations` says `buildObservation` publishes a bounded opportunity list with `tool`/`label`/`requires` so a text-only agent can act on it, and `get_profit_levers` is the full catalog (`lat.md/tool-catalog.md#Info, compliance, and systems`). `lat.md/marketing-channels.md#Forward contracts and collections` requires forward offers to be quoted with premiums; `lat.md/events-markets.md#Market report rhythm` publishes report days and a noisy cash bid.

## What works now (seed 1, probe a)

| Read | Current source | Probe verdict |
|---|---|---|
| `get_market_prices` | `src/farmbench/tools/registry/observe.ts:743` | OK; returns full market state (prices, price profiles, open contracts, positions) |
| `get_market_offers` | `src/farmbench/tools/registry/observe.ts:1321` | OK; per crop: spot, `forwardPriceCents` = `forwardOfferPriceCents(spot)`, buyers and delivery slots. Probe: corn spot 460 → forward 481 (+4.5% = `FORWARD_PREMIUM_BPS`), buyers `spot_elevator`, `coop_contract` |
| `manage_markets calendar` / `bid` | `src/farmbench/tools/registry/market-rhythm.ts:24` | OK; calendar lists days 90/190/210/250 with bands; bid for corn = 455 (`cashBidCents`, `market-rhythm.ts:132`) |
| `get_profit_levers` | `src/farmbench/engine/profit-opportunities.ts:247-269` | OK; all 35 levers returned, including `contract_sale`, `hedge_futures`, `negotiation`, `market_rhythm`, `coop_capital` |
| Market-report view | `src/farmbench/engine/observe.ts:1191-1198` | OK; `marketReport:{enabled:true, appliedReports:0}` on day 1 (dispatcher auto-seeds the seam at `src/farmbench/runner/dispatcher.ts:366-377`) |
| Margin/position state | `get_options` (`advanced-systems.ts:127`), `get_market_prices` | Open option positions expose `marginCents`; futures positions expose `marginCents` and `entryPriceCents` |

All 25 persona tools probed in `availableTools(session)` were present (`sell_spot` is phase-gated to evening, which is correct). The registry throws on duplicate names (`src/farmbench/tools/registry.ts:407-417`), so there is no shadowing (CDM-10, Info FIXED).

## What is broken or missing now

- **CDM-19 (Low, NEW): pricing variants and fee bands are not surfaced in any read tool.** `get_market_offers` returns only `spotPriceCents`, `forwardPriceCents`, `buyers` and `deliverySlotsByBuyer` (`observe.ts:1347-1356`). Neither HTA/basis/min-price nor the calibrated `CONTRACT_FEE_BANDS` (`src/farmbench/engine/calibrated-finance.ts:37`) appear in any observation or read result — the agent only discovers they exist by reading the `sign_marketing_contract` description. The `marketReport` observation publishes only `enabled` and an `appliedReports` count, not the next report day or bid.
- **CDM-15 (Low, NEW): marketing levers absent from the fresh-run opportunity slice.** `opportunityRelevance` gives `contract_sale`, `hedge_futures`, `negotiation`, `market_rhythm` and `coop_capital` relevance 0 unless `coopActive` is true (`src/farmbench/engine/profit-opportunities.ts:395-398`, `:459-464`), where `coopActive` requires a co-op seam, an existing contract or `marketSalePaths`. Probe a: day-1 observation `opportunities` = `poultry`, `crop`, `livestock_processing`, `herd`. The exact levers this persona needs are only in the full `get_profit_levers` list, not the four-slot prompt.
- `get_shared_market` is empty under the standard ruleset (no competitor catalog wired), as recorded in the sibling audit; it is out of scope for a contract marketer.

## Exact fixes

1. Extend `get_market_offers` (`observe.ts:1321`) to emit `pricingVariants: ['forward','hta','basis','min_price','deferred_pay']` and the published fee bands from `CONTRACT_FEE_BANDS`, so a text-only agent can price the variants without guessing. Add a `nextReportDay`/`cashBidCents` line to the `marketReport` view (`observe.ts:1194`).
2. Give the contract/hedge levers a small non-zero baseline relevance (e.g. 5) in `opportunityRelevance` (`profit-opportunities.ts:459-464`) so at least one appears in the four-slot slice on day 1; keep `get_profit_levers` authoritative. Add a regression that a fresh observation includes `contract_sale` or `hedge_futures`.
3. Keep the auto-seeded market-rhythm seam (`dispatcher.ts:366-377`) and the full lever list; do not regress CDM-07/CDM-10.
