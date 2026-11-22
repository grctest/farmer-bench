# Stage 1 — Orientation

Before selling, the agent needs to see the seeded evening-close path, the current quote and the buyer terms that will be used at settlement. The read surface is healthy: two live observe tools publish the market state and forward offers, and the agent prompt names `sell_spot` with its engine-quoted price rule. What is missing is any *interpretation* — no pulse/timing alert and no sale-timing profit lever — so the agent must derive the seasonal edge itself from raw price numbers.

## What works

- `get_market_prices` is a live, phase-agnostic read tool (`phase: '*'`) that returns the full `MarketState` (`pricesCents`, `priceProfiles`, `lastClose`) or `createMarketState()` as a fallback: `src/farmbench/tools/registry/observe.ts#observeToolEntries:740-754` (tool order 19, `name: 'get_market_prices'`). Its caller chain is registry assembly → `listTools`/`toolsForPhase` (`src/farmbench/tools/registry.ts`) → dispatcher, so it is genuinely exposed.
- `get_market_offers` returns the same market state plus per-crop `spotPriceCents`, `forwardPriceCents`, buyer channel ids and `deliverySlotsByBuyer`, using `marketPrice` for the spot quote: `src/farmbench/tools/registry/observe.ts:1318-1372`. Buyer delivery terms are therefore observable before a sale.
- `buildObservation` publishes a compact state view every round, including cash, NAV, opportunities, notices and deadlines (`src/farmbench/engine/observe.ts#buildObservation:667`, return at `:1208-1271`); its cache is identity-keyed (`cachedObservation` at `:89-108`). [[lat.md/tools#Tools#Observations]]
- The agent prompt explicitly teaches the sale contract: "Evening-only tools: sell_spot…", "The sale price is engine-quoted from the market and any caller priceCents is ignored", plus the `sell_spot: ['crop','lotId','qty','scheduleHaul']` cheat-sheet (`src/farmbench/providers/prompt.ts#PROMPT_TEMPLATE_LINES:88-99`, `#CORE_TOOL_ARGUMENTS:102-129`); a unit test pins the signature into the prompt (`tests/unit/engine/p2-observation-market-paths.test.ts:300-317`).
- `get_observation` is backed by the same builder (`src/farmbench/engine/observe.ts#cachedObservation:89-108`, `#buildObservation:667`), so the agent sees cash/NAV before deciding whether a pulse-timed sale matters.

## What is broken or missing for an AI agent

- **No price-path or timing signal in the observation.** The `Observation` interface has no `market`/`prices`/`pricePath` slice; the only market field is the opt-in `marketReport: {enabled, appliedReports}` from `market-rhythm` (`src/farmbench/engine/observe.ts#Observation:443-535`, specifically `:525-528`). The agent must call a second tool and do its own pulse detection.
- **No sale-timing alert.** The ~30 alert sources assembled in `buildObservation` include `marketRhythmAlerts` but nothing for the seasonal path, pulse proximity or "quote above lot book value" (`src/farmbench/engine/observe.ts:936-973`). [[lat.md/events-markets#Markets and risks#Markets and prices]]
- **`sell_spot` is not a published profit opportunity.** `PROFIT_OPPORTUNITIES` lists `direct_sale`, `specialty_sale`, `forage`, etc. but no spot-sale/timing lever (`src/farmbench/engine/profit-opportunities.ts:16`), so `Observation.opportunities` (populated at `observe.ts:1215-1222` via `visibleProfitOpportunities`) never points the agent at the core tool.
- **Fallback when `state.market` is absent uses unprovenanced constants.** `get_market_prices` and `get_market_offers` both fall back to `createMarketState()` with no arguments (`observe.ts:751,1328`), which loads the hard-coded `DEFAULT_PRICE_PROFILES` rather than catalog-derived prices — see [stage 4](stage-4-price-profile-state.md).

## How to fix

- Add an optional `pricePath` slice to `Observation` (last close, current quote per sellable crop, distance in days to `preHarvestPeakDay`/`harvestPeakDay`) populated from `state.market.priceProfiles` inside `buildObservation` (`observe.ts:1208-1271`), so timing is visible without a second call.
- Add `priceTimingAlerts()` to the alert list at `observe.ts:936-973` that fires when the engine quote exceeds a sellable lot's `valueCentsPerUnit` or when a pulse window opens, with `enablingTool: 'sell_spot'`.
- Add a `spot_timing` entry to `PROFIT_OPPORTUNITIES` (`profit-opportunities.ts:16`) with tool `sell_spot` and a prerequisite of "a graded lot and an evening phase".
- Make the read-tool fallbacks accept catalog base prices (pass the same `marketBasePrices` used at `scenario.ts:328-336`) instead of silently switching to `DEFAULT_PRICE_PROFILES`.

## Evidence

Source-verified tool registry and observation builder: `src/farmbench/tools/registry/observe.ts:740-754,1318-1372`; `src/farmbench/engine/observe.ts#buildObservation:667,936-973,1208-1271`; `src/farmbench/providers/prompt.ts:88-129`; `src/farmbench/engine/profit-opportunities.ts:16`; `tests/unit/engine/p2-observation-market-paths.test.ts:300-317`. Wiki context: [[lat.md/tool-catalog#Tool catalog#Observation and memory]], [[lat.md/tool-domains#Tool domains#Registry groups]], [[lat.md/tools#Tools#Observations]]. Runtime fixed-seed probe unavailable (environment EIO), see folder README.
