# Stage 2 — Bid generation

`cashBidCents` is the persona's primary signal, and the suspected "dead helper" concern is **disproved for computation**: the helper is seeded, bounded around a real market close, and has a live tool caller. It is nonetheless read-only and advisory — it never becomes the price of a sale, and it returns `null` for livestock species. The agent can rely on its determinism but must not treat it as an executable quote.

## What works

- `cashBidCents(state, crop, seed)` returns `max(1, round(current * (0.98 + cadence*0.04)))` where `current = state.market.pricesCents[marketCrop(crop)]` and `cadence = uniform(seed,'markets.report',state.clock.day,'bid:'+crop,0)` (`src/farmbench/engine/market-rhythm.ts:132-147`). The ±2% band is bounded and tied to the live close.
- The run seed reaches the tool: `invokeToolCore` calls `tool.invoke(...,{catalog, capacityResources, seed: session.run.seed, ...})` (`src/farmbench/runner/dispatcher.ts:1308-1314`), and the tool forwards it (`src/farmbench/tools/registry/market-rhythm.ts:37-38,60`).
- The underlying close is genuinely simulated: `stepMarketPrices` (`src/farmbench/engine/markets.ts:253-325`) is called by the live `createMarketSystem` markets tick (`src/farmbench/engine/market-system.ts:135-141`), so the bid is anchored to a moving, seeded price path, not a constant. [[lat.md/events-markets#Markets and prices]]
- The committed unit test asserts the bid is positive and ≤ `spot*1.04` (`tests/unit/engine/market-rhythm.test.ts:77-84`).

## What is broken or missing for an AI agent

- **Read-only by contract.** The helper's own doc comment says "read-only, observability-respecting" (`src/farmbench/engine/market-rhythm.ts:131`). Its only production caller is the `action=bid` tool, which returns `{state, code:'OK', data:{crop,bidCents}}` unchanged (`src/farmbench/tools/registry/market-rhythm.ts:55-62`). Calling it never posts cash, a receivable, or a notice.
- **The bid is not the settlement price.** `sell_spot` uses `counterpartySalePriceCents` → `marketPrice` → `state.market.pricesCents` plus reputation and grade settlement (`src/farmbench/tools/registry/markets.ts:200-217,440-473`), not `cashBidCents`. A bid/sell decision based on the ±2% signal therefore cannot control realized revenue; tool friction, drying, shrink, and queue debits also hit proceeds (`:390-424,544-609`). [[lat.md/marketing-channels#Elevator and freight]]
- **No advisory provenance on the result.** The tool returns only a bare `bidCents` number (`src/farmbench/tools/registry/market-rhythm.ts:60`); it does not say `isSettlementPrice:false`, which quote it derived from, or which `enablingTool` would execute at that price. A naive agent can readily mistake it for a fillable quote.
- **Livestock bid returns `null`.** Market state has only crop price keys (`src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES:116-182`, `marketCrop:330-334`), so `action=bid` for `cattle`/`hog` yields `bidCents:null` with no explanation. [[lat.md/events-markets#Market report rhythm]]

## How to fix

1. Return an advisory envelope from `action=bid`: `{crop, bidCents, engineQuoteCents, bandBps:[-200,200], isSettlementPrice:false, enablingTool:'sell_spot'}`, and include the target lot id when supplied.
2. Give `sell_spot` an optional `atBid:true` mode that prices from `cashBidCents` while still passing through the same ledger/grade/friction path, so the signal becomes executable without trusting a caller-supplied price.
3. For livestock, either add `cattle`/`hog` price keys to market state or return an explicit `bidUnavailable:'no-livestock-price-key'` reason instead of `null`.

## Evidence

- `src/farmbench/engine/market-rhythm.ts:131-147`; `src/farmbench/tools/registry/market-rhythm.ts:55-62`; `src/farmbench/runner/dispatcher.ts:1308-1314`; `src/farmbench/engine/markets.ts:116-182,253-325,330-334`; `src/farmbench/engine/market-system.ts:135-141`; `src/farmbench/tools/registry/markets.ts:200-217,390-424,440-473,544-609`; `tests/unit/engine/market-rhythm.test.ts:77-84`. Fixed-seed runtime probe unavailable (environment EIO), see folder README.
