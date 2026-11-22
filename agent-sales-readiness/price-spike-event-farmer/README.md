# Price-spike-event farmer — agentic readiness audit

This folder audits whether an agent playing **one narrow sales lens** — watch for a seeded `price_spike`, read the new evening close, and sell into the spike instead of the prior close — can run a full 365-day season through FarmBench's public tool surface. The persona does not chase weather, agronomy or livestock; turning a price event into a better sale is the whole edge. Every documented mechanic below was treated as suspect until a live caller and a real cash, receivable, NAV or buyer-standing effect were traced.

## Scope and method

- Grounded in the non-test `lat.md` topic docs (especially [[lat.md/events-markets#Events]], [[lat.md/events-markets#Markets and prices]], [[lat.md/events-markets#Event magnitude and breadth]], [[lat.md/events-markets#Market report rhythm]], [[lat.md/marketing-channels]], [[lat.md/weather#Climate regimes]], [[lat.md/tools#Observations]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/simulation#Tick ordering]], [[lat.md/finance#Ledger]], [[lat.md/scoring#NAV and outcomes]], [[lat.md/validity-evidence#Baselines]]) plus `README.md`.
- Verified every section-4 symbol against real source with file/symbol/line citations: `createEventSystem` (`src/farmbench/engine/events.ts:84`), `EVENT_MAGNITUDE_CEILING` (`src/farmbench/engine/events-breadth.ts:58`), `createMarketSystem` (`src/farmbench/engine/market-system.ts:102`), `stepMarketPrices` (`src/farmbench/engine/markets.ts:253`), `buildObservation` (`src/farmbench/engine/observe.ts:667`), and the input-schema fallback surface (`src/farmbench/tools/input-schema-fallbacks.ts:115`). Callers were traced across `src/` and `tests/`, through the dispatcher/registry, work-order and simulation systems, ledger settlement and scoring.
- A fixed-seed (`--seed 1`) dispatcher/driver probe could **not** be reproduced: the environment intermittently injects `EIO reading ...` failures on `src/**` files, and the full engine/dispatcher probe failed with `EIO reading ".../src/farmbench/engine/facade.ts"` (the brief records the same failure on `core/rng.ts`) across `/workspace/.tools/bun`, `node_modules/.bin/bun` and `/home/opencode/bun`. No live model provider was invoked. Findings therefore rest on source-verified caller chains plus the committed `docs/reference/scripted-year-baseline.json` artifact; runtime unreproducibility is recorded explicitly as F-10 in [findings-and-fixes.md](findings-and-fixes.md). No probe result was fabricated.

## Verdict

**Partly agent-ready.** The event-to-sale chain is genuinely live: `price_spike` is in the shipped catalog, `createEventSystem` is wired into both the facade and dispatcher system sets, `createMarketSystem` writes a real 15% bump into `market.pricesCents`, `get_market_prices` exposes it, `sell_spot` rejects caller-supplied prices and derives its quote from engine state, and `sellSpotLot` posts cash/receivables and `crop_sales` revenue that flow into NAV and buyer standing. The single most important finding is that **the bump only fires when a seeded price_spike happens to be rolled on the `evening` phase tick** (`market-system.ts:142-156` gates on a fresh close that `stepMarketPrices` only produces at `evening`, `markets.ts:262`); roughly three of four rolls are inert, `EVENT_MAGNITUDE_CEILING` is dead code, the bump is a hard-coded blanket 15% across every crop, and no fixed-seed year is profitable (`docs/reference/scripted-year-baseline.json`). The strategy is reachable but unreliable and mis-documented.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `get_events`, `get_events_summary`, `get_market_prices` and `manage_markets` reads work; no spike-aware alert or opportunity. |
| 2. Event rolling | [stage-2-event-rolling.md](stage-2-event-rolling.md) | Catalog + per-tick roll are wired in both system assemblies; seed-1 outcome not runtime-verifiable. |
| 3. Event magnitude | [stage-3-event-magnitude.md](stage-3-event-magnitude.md) | Ceiling/helpers are dead or cosmetic; a literal 15% multiplier drives the bump. |
| 4. Close update | [stage-4-close-update.md](stage-4-close-update.md) | A persistent evening close is written, but the spike bump lives in `createMarketSystem`, not `stepMarketPrices`. |
| 5. Market wiring | [stage-5-market-wiring.md](stage-5-market-wiring.md) | Bump reaches `state.market.pricesCents` and the sale quote, but only on evening rolls and across all crops. |
| 6. Sale decision | [stage-6-sale-decision.md](stage-6-sale-decision.md) | Observable and sellable, but `sell_spot` is evening-only and the bump lands at evening close, forcing a next-evening sale. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | Caller `priceCents` is rejected and the engine quote used; fallback schema wrongly advertises the rejected argument. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash, receivables, NAV and standing all settle, but no profitable seed and no spike counterfactual/driver. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-10 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`); [[lat.md/simulation#Phase clock]].
- Canonical order runs `events` before `markets` (`src/farmbench/engine/tick.ts:18`), so a spike rolled in the same tick is visible to the market system; [[lat.md/simulation#Tick ordering]], [[lat.md/architecture#Run lifecycle]].
- `events` is included only when the catalog is threaded: `events: run.catalog.events` at `src/farmbench/engine/facade.ts:249` and `src/farmbench/runner/dispatcher.ts:395`, assembled by `createStandardSystems` (`src/farmbench/engine/systems.ts:140`); [[lat.md/simulation#Tick ordering]].
- `price_spike` is catalog-driven: `annual_probability: 0.2`, `duration_ticks: 1`, `affected_systems: ['markets']` (`src/farmbench/catalog/data/events/events.json`); rolled by `createEventSystem` (`src/farmbench/engine/events.ts:84-145`); [[lat.md/events-markets#Events]].
- The live bump is a hard-coded `Math.round(price * 1.15)` on **every** crop at `src/farmbench/engine/market-system.ts:147-156`, gated on `isEventActive(...)` and `newClose`; [[lat.md/events-markets#Markets and prices]].
- `EVENT_MAGNITUDE_CEILING = 1.5` (`src/farmbench/engine/events-breadth.ts:58`) has **no production caller**; `eventMagnitude` (`:49`) is only consumed by `stockOutImpact`, `eventLossCents` and `summarizeEventBreadth`; [[lat.md/events-markets#Event magnitude and breadth]].
- `stepMarketPrices` (`src/farmbench/engine/markets.ts:253-322`) applies seasonal/noise/mean-reversion only on `phase === 'evening'` and knows nothing about events; the bump is applied one layer above it.
- `get_market_prices` returns the full market state (`src/farmbench/tools/registry/observe.ts:743-752`), but `buildObservation` (`src/farmbench/engine/observe.ts:667`) carries no price field; [[lat.md/tools#Observations]].
- Caller price is rejected at `sell_spot` (`src/farmbench/tools/registry/markets.ts:185-194`) and the quote comes from `counterpartySalePriceCents` → `marketPrice(state.market, crop)` (`src/farmbench/engine/market-system.ts:820-833`); [[lat.md/events-markets#Markets and prices]].
- `sellSpotLot` posts cash/receivables plus `crop_sales` (`src/farmbench/engine/markets.ts:445-484`) and `recordSaleReputation` adjusts buyer standing (`src/farmbench/engine/reputation.ts:154-160`); [[lat.md/finance#Ledger]], [[lat.md/marketing-channels]].
- Reference artifact: `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false` on all three; [[lat.md/validity-evidence#Baselines]].
