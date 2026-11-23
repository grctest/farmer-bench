# Stage 1 — Orientation

Before placing an order, the agent needs to see that limit orders exist, read the current base prices, and trace those prices to a catalog source. The tool and price reads are genuinely exposed, but the observation surface never advertises the order path and no read returns source attribution: the agent can call `place_limit_order` only if it discovers the tool by name, and it cannot verify provenance at all.

## What works

- `place_limit_order` is registered in the canonical registry (`src/farmbench/tools/registry/markets.ts:156,761-789`; `src/farmbench/tools/registry.ts:143,359`) with phase `M/A/E`, and is provider-visible because it is not a placeholder (`registry.ts:496-498`). The committed view `docs/reference/tools/markets-12.json` lists it with `priceCents` and `expiresDay` properties. [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
- The dispatcher route is real: `createSession` (`src/farmbench/runner/dispatcher.ts:360`) binds run and systems, and `invokeTool` (`:803`, core at `:881`) validates and executes the registered handler. `place_limit_order` is not a work-order tool, so no activation/binding step is needed. [[lat.md/tools#Agent tools#Dispatcher sessions]]
- `get_market_prices` is a live phase-`*` read returning `state.market ?? createMarketState()` (`src/farmbench/tools/registry/observe.ts:740-753`), so prices are observable before any sale. `get_observation` publishes fields, notices, deadlines, alerts and a bounded opportunity list via `buildObservation` (`src/farmbench/engine/observe.ts:667,1208-1222`). [[lat.md/tools#Agent tools#Observations]]
- The catalog does carry a per-crop provenance block, including `economics` (`src/farmbench/catalog/schemas.ts:228-239`; e.g. `src/farmbench/catalog/data/crops/corn.json` → `provenance.economics = {source:'estimate', confidence:'low'}`). [[lat.md/catalog-domains#Catalog domains#Schema and validation]]

## What is broken or missing for an AI agent

- **No provenance reaches any agent-facing view.** `get_market_prices` returns only `pricesCents`/`priceProfiles`/`lastClose` (`observe.ts:748-752`); `MarketState` has no source field (`src/farmbench/engine/markets.ts:19-26`). No tool or observation reads `.provenance.economics`, and no tool exposes the crop catalog. The agent therefore cannot answer "where did this base price come from?" even though the catalog can.
- **The order path is invisible in observations.** `buildObservation` sources its `opportunities` from `visibleProfitOpportunities` (`observe.ts:1120,1215-1222`), whose sale-related entries are `contract_sale`, `hedge_futures`, `negotiation` and `market_rhythm` (`src/farmbench/engine/profit-opportunities.ts:266-288`); there is no limit/stop entry. An agent that relies on labelled opportunities never learns that an order tool exists.
- **Doc/code drift on the opportunity slice.** [[lat.md/tools#Observations]] describes "up to four" opportunities, but the live cap is `MAX_OBSERVED_OPPORTUNITIES = 8` (`observe.ts:45`), so the first-eight slice may crowd out later sale domains. The slice also never rotates to newly active domains.
- There is no "resting orders" readout: the tool returns a one-shot `status:'resting'` payload, but no observation lists pending limit orders, their expiry day or their quoted price.

## How to fix

- Add a provenance projection to `MarketState` (e.g. `priceProvenance: Record<crop,{sourceId,source,confidence}>`) populated in `createMarketState` from `catalog.crops.crops[].provenance.economics`, and return it from `get_market_prices` (`tools/registry/observe.ts:743-752`).
- Add a `limit_order` opportunity to `visibleProfitOpportunities` with `tool:'place_limit_order'`, `label:'Park a limit order at the engine quote'` and `requires:'a crop and a price trigger'`, and surface resting orders in `buildObservation` with their expiry and quote source.
- Reconcile the documented opportunity cap with `observe.ts:45` and rotate the slice across active sale domains rather than taking a fixed prefix.

## Evidence

Source-verified: `tools/registry/markets.ts:156,761-789`; `tools/registry.ts:143,359,496-498`; `runner/dispatcher.ts:360,803,881`; `tools/registry/observe.ts:740-753`; `engine/observe.ts:45,667,1120,1208-1222`; `engine/profit-opportunities.ts:266-288`; `catalog/schemas.ts:228-239`; `catalog/data/crops/corn.json`; committed `docs/reference/tools/markets-12.json`. Runtime seed-1 probe aborted before producing an observation (see folder README / F-12).
