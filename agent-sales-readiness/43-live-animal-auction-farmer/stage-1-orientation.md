# Stage 1 — Orientation

The agent must be able to learn from the public surface that an auction action exists, what reserve and bid band to expect, and which deductions will be taken. Livestock inspection reads work and an advisory weight-class read exists, but the observation builder, opportunity catalogue and advertised tool description contain no auction action, reserve guidance, bid band or fee disclosure — so the agent must guess or read source to discover the persona's core action.

## What works

- `manage_livestock` is state-gated on owning a herd (`src/farmbench/tools/livestock/livestock.ts:18-20`), and `manageLivestock action=inspect` returns the herd (or all herds) with care/movement detail (`registry-livestock.ts:95-132`). A seed-1 probe obtained starter herd `H-001`, 60 head, directly from `createSession(...).run.state.livestock[0]`. [[lat.md/tool-catalog#Field and animals]]
- `manage_markets action=weight` maps species aliases to cattle/hog and returns a weight class, `advice` ('wait'/'sell') and target weight via `weightClassAdvice` (`src/farmbench/tools/registry/market-rhythm.ts:63-95`; `src/farmbench/engine/market-rhythm.ts:149-162`). This is genuinely reachable and read-only. [[lat.md/events-markets#Market report rhythm]]
- `manage_markets action=calendar` exposes the report calendar and `marketRhythmAlerts` (`tools/registry/market-rhythm.ts:46-54`), so scheduled-market information is visible before a sale.
- The observation object carries cash, work orders, alerts, deadlines and a bounded opportunity list (`src/farmbench/engine/observe.ts#buildObservation:897,1953-1966`), giving the agent general orientation around the sale.

## What is broken or missing for an AI agent

- **No auction signal in observation (F-04).** `buildObservation` has zero occurrences of auction, bid, reserve, shrink or yardage; its opportunity slice is assembled at `observe.ts:1859,1954-1961` from `visibleProfitOpportunities`, whose only livestock entry is the generic "Feed, water and sell herd products" / `manage_livestock` / "an owned herd" (`src/farmbench/engine/profit-opportunities.ts:133-137`). There is no `enablingTool` pointing at auction, no reserve guidance and no expected-deduction estimate. [[lat.md/tools#Observations]]
- **The tool description hides the action (F-04).** The registered description lists inspect, feed, water, collect, treat, sell, movement, report_disease, standstill_status, depopulate, minerals, colostrum, breed, reserves, growth_curve — but **not** auction, processor_delivery or genetics (`src/farmbench/tools/livestock/livestock.ts:16-17`). A text-only agent cannot learn `action:'auction'` from the exposed tool contract.
- **The provider hint is even thinner (F-04).** `manage_livestock: ['action', 'herd_id']` in `src/farmbench/providers/prompt.ts:128` omits `headCount` and every economics argument; the native fallback schema does accept them (`input-schema-fallbacks.ts:221-228`), so the two views disagree.
- **The "daily bid" is not an animal bid.** `cashBidCents` reads `state.market.pricesCents[marketCrop(crop)]` and is only reachable through `manage_markets action=bid` with a crop argument (`src/farmbench/engine/market-rhythm.ts:131-147`; `tools/registry/market-rhythm.ts:55-61`). It is advisory and never feeds the auction quote, which is derived from the catalog meat price in `registry-livestock-depth.ts#auctionBookValueCentsPerHead:99-120`. [[lat.md/events-markets#Markets and prices]]

## How to fix

1. Add an `auction` entry to `visibleProfitOpportunities`/`buildObservation` with `tool:'manage_livestock'`, `label` naming sealed bids, and `requires` naming an eligible herd and a settled sale/movement record; include it in the rotating four-item opportunity slice so it is not permanently crowded out.
2. Add a read-only `manage_livestock action=auction_quote` (or extend `action=inspect` with an `auction` block) that returns `auctionBookValueCentsPerHead`, engine reserve `round(base × AUCTION_RESERVE_FRACTION)`, fee schedule and `AUCTION_SHRINK_PCT`, so the agent can plan a reserve strategy before calling the mutation.
3. Add `auction`, `headCount`, `transport` and `premiumChannel` to the registered tool description and to the provider argument hint in `providers/prompt.ts:128`, matching the native schema keys already present in `input-schema-fallbacks.ts:221-228`.

## Evidence

Source-verified: `src/farmbench/engine/observe.ts:897,1859,1953-1966`; `src/farmbench/engine/profit-opportunities.ts:133-137`; `src/farmbench/tools/livestock/livestock.ts:8-21`; `src/farmbench/providers/prompt.ts:128`; `src/farmbench/tools/registry/market-rhythm.ts:46-95`; `src/farmbench/engine/market-rhythm.ts:131-162`; `src/farmbench/tools/livestock/registry-livestock.ts:95-132`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:99-120`. Fixed-seed seed-1 dispatcher probe ran and returned a live starter herd; no EIO was observed for `/workspace/.tools/bun`.
