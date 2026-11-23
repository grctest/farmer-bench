# Stage 4 — Buyer quote

The agent needs `sell_spot` to be exposed, phase-reachable and authoritative: the engine quote must win and a caller-supplied price must be rejected. **This stage works and was confirmed by a real fixed-seed probe.** The only caveat is that the bid shown by `get_market_offers` is the raw market price rather than the reputation-adjusted quote used at settlement.

## What works

- **F-09 — caller price is rejected.** `sell_spot` checks `if (input['priceCents'] !== undefined)` and returns `INVALID_SALE` with `"spot price is engine-controlled"` (`src/farmbench/tools/registry/markets.ts:185-194`). Seed-1 probe, after two `end_phase` calls reached the `E` phase: `invokeTool(s,'sell_spot',{crop:'corn',quantity:10,priceCents:999999})` → `{ok:false, code:'INVALID_SALE', data:{field:'priceCents', reason:'spot price is engine-controlled'}}`.
- The quote is engine-derived: `counterpartySalePriceCents(state, COUNTERPARTY.elevator, marketCrop)` (`markets.ts:201-205`), falling back to the catalog base price only when no quote exists (`:206-210`), and `INVALID_SALE` if neither is positive (`:211-217`). `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:819-833`) derives the base from `marketPrice(state.market)` and applies `getReputationScore`; [[lat.md/events-markets#Markets and prices]] says caller marks cannot enter this price.
- `settle_elevator` similarly accepts `priceCentsPerBu` for compatibility but never uses it for lot settlement (`src/farmbench/tools/registry/logistics.ts:622-630`) and reports it in `ignoredArgs` (`:969`); specialty settlement does the same (`markets-specialty.ts:735,777-778`).
- The tool is genuinely exposed: `sell_spot` is declared in `marketsToolEntries` (`markets.ts:160-166`, phase `E`), spread into the one canonical registry (`src/farmbench/tools/registry.ts:63,143`), resolved by `findTool` (`registry.ts:447`) and dispatched by `invokeToolCore` (`src/farmbench/runner/dispatcher.ts:881,937`). The fallback schema exposes `crop`, `quantity`, `lotId`, `scheduleHaul` and even `priceCents` (`input-schema-fallbacks.json`), so native tool-callers can express real arguments; [[lat.md/tool-domains#Schema fallbacks]].

## What is broken or missing for an AI agent

- **F-08 — observed bid ≠ settlement quote.** `get_market_offers` publishes `spotPriceCents = marketPrice(market, marketCrop) || base.amount_cents` (`src/farmbench/tools/registry/observe.ts:1339-1340`) without the reputation multiplier that `counterpartySalePriceCents` applies (`market-system.ts:828-832`). A buyer with standing ≠ 50 therefore shows one price and settles another; the agent cannot reproduce the quote from public reads.
- **F-02 — no bid/grade context in `buildObservation`.** The seed-1 probe serialized `obs.data` with no `bid`, `grade` or `discount` keys, so the agent must remember to call `get_market_offers` and `get_inventory` separately; there is no enabling hint naming `sell_spot` for a graded lot (`profit-opportunities.ts:20-304` has no `sell_spot` row).
- A day-1 `sell_spot` without a lot correctly failed with `INVALID_SALE` "no inventory lot for corn" in the probe; in a real season the agent must first harvest, dry and (when delivery is enforced) schedule hauling — `markets.ts:270-313` returns `DELIVERY_REQUIRED` or schedules a haul, matching [[lat.md/events-markets#Markets and prices]].

## How to fix

1. Make `get_market_offers` call `counterpartySalePriceCents(state, 'elevator', crop)` so the displayed bid equals the `sell_spot` quote, and add a `quoteBasisCents`/`buyerStandingScore` field for reconciliation.
2. Add a `sell_spot` observation opportunity carrying the graded lot id, its `grade`, the engine quote and the expected `qualityAdjustedPriceCents` so the agent can act and verify in one loop.
3. Keep the `priceCents` rejection and add a regression test that a caller price equal to a huge value never changes `cashCents`; the probe already confirms the current guard.

## Evidence

Source-verified: `markets.ts:160-166,185-217,201-210,270-313`; `market-system.ts:819-833`; `logistics.ts:622-630,969`; `markets-specialty.ts:735,777-778`; `registry.ts:63,143,447`; `dispatcher.ts:881,937`; `observe.ts:1339-1340`. Seed-1 probe: `PHASE evening` after two `end_phase` calls, caller price → `INVALID_SALE`, no-lot → `INVALID_SALE`. [[lat.md/tool-catalog#Markets and logistics]]
