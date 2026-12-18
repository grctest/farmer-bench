# Stage 1 — Orientation

**Question:** can the agent see active supply shocks and current fuel/fertilizer
quotes before committing to a sale?

**Verdict: PARTIAL.** The read tools exist, are provider-visible and report
state-derived quotes, but at `--seed 1` there is nothing active to see, and the
compact observation exposes only the fuel quote (never fertilizer or a shock
summary).

## Expected from the docs

- `lat.md/events-markets.md` (Supply shocks and competitors): shocks shape input
  availability; `supplyShockPriceMultiplier` and `rationedSupplyQuantity` shape
  availability; the input-market read path surfaces the live multiplier
  (`marketing-channels#Input market quote derivation`).
- `lat.md/marketing-channels.md`: `get_input_market` returns per-product quotes
  with `shockIds`, supplier standing and seeded `priceShockApplied`/`strikeExpected`
  outcomes; the helpers are pure reads that mutate nothing.
- `lat.md/tools.md`: `buildObservation` projects one compact view per round and
  every number states its basis.

## What works (source-verified)

- `src/farmbench/tools/registry/markets.ts#marketsToolEntries` registers
  `get_input_market` (order 74, phase `'*'`). Its handler computes
  `activeSupplyShocks(state.supplyShocks?.records, clock)` and maps every catalog
  product through `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`
  (`markets.ts` lines ~2029–2057). Live-caller chain: dispatcher → `TOOL_REGISTRY`
  → `marketsToolEntries` → `inputMarketQuote` → `supplyShockPriceMultiplier` /
  `supplyShockRationingPct` / `rationedSupplyQuantity`.
- `src/farmbench/tools/registry/advanced-systems.ts#supplyShocksTool` registers
  `get_supply_shocks` (order 118, phase `'*'`, `readOnly: true`), which calls
  `src/farmbench/engine/market-rhythm.ts#supplyShockReadContext` with optional
  `category`/`productId`. It returns active and expired records, aggregate
  `severity`, and (when a category is supplied) the stacked `priceMultiplier`
  and tightest `rationingPct`, plus the explicit disclosure
  `context: 'input-cost'` and `salePriceEffect: 'none'`.
- The observation carries a diesel quote through
  `src/farmbench/engine/observe.ts#buildObservation` →
  `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` at `v6.fuel.quoteCentsPerL`.

## Fixed-seed probes (runtime-probed)

- `get_input_market` at seed 1, day 1: `activeShocks: []`; diesel
  `{unitPriceCents: 120, priceMultiplier: 1, rationingPct: 100,
  priceShockApplied: false}`; first fertilizer (`fertilizer-n`)
  `{unitPriceCents: 55, priceMultiplier: 1, rationingPct: 100}`.
- `get_supply_shocks` at seed 1 with no active shock: `active: []`,
  `severity: 0`, no `priceMultiplier`/`rationingPct` rows.
- Observation with an injected fuel shock: `v6.fuel.quoteCentsPerL` moves
  120 → 180. With an injected fertilizer shock the observation is unchanged:
  there is no fertilizer quote in the compact view.
- `get_supply_shocks` with the injected fertilizer record and
  `category: 'fertilizer'` reports `priceMultiplier: 1.8`, `rationingPct: 75`,
  `severity: 0.6`, `salePriceEffect: 'none'`.

## Gaps

- **S1 (High):** at `--seed 1` the orientation tools have nothing to report for
  a whole season. See [02-shock-rolling.md](02-shock-rolling.md) and
  findings S1.
- **S19 (Low):** the observation's `opportunities` slice is built from
  `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`,
  which contains no supply-shock or input-cost lever; the only shock hint is
  the one-shot `SUPPLY_SHOCK_STARTED` notice mapped to `get_input_market` in
  `src/farmbench/engine/observe-alerts.ts`. A shock that starts before the
  agent's first round, or any later reminder, is invisible unless the agent
  chooses to call the read tool.
- **S13 (Low):** the observation's fuel quote calls
  `dieselQuoteCentsPerL` without `catalogProduct`, so it uses the 120 c/L
  fallback rather than the catalog diesel price that the order and refuel paths
  use. Today both are 120, but the two read paths are not one authority.

## Fixes

1. Give the observation a compact `inputCosts` block (diesel quote, fertilizer
   quote range, active shock ids with expiry) so orientation does not depend on
   remembering a tool name.
2. Add an input-cost/shock lever to `PROFIT_OPPORTUNITIES` with
   `requires: ['get_supply_shocks']`.
3. Pass the catalog diesel product into the observation's
   `dieselQuoteCentsPerL` call (S13).
