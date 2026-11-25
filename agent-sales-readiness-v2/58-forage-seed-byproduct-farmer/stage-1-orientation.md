# Stage 1 — Orientation

The agent must see forage lots, storage state, RFV results and the sale tools before it can run the hay business. **Alerts and profit opportunities exist, but the observation carries no RFV result, lot quote or sale arguments, and the `forage` opportunity points at a tool that cannot sell.**

## What works

- `forageAlerts` are merged into observation (`src/farmbench/engine/observe-views.ts:73,1776`), and `buildObservation` publishes the sales view when present (`src/farmbench/engine/observe.ts:1249`).
- `visibleProfitOpportunities` includes a `forage` opportunity ("Mow, bale and sell a forage crop", `requires: 'a forage stand'`) (`src/farmbench/engine/profit-opportunities.ts:48-52`) and a `sell_forage_byproduct` opportunity ("Sell forage, seed or a marketable byproduct", tool `sell_forage`) (`:333-336`), with applicability checks for forage stands or seed/byproduct lots (`:483-495`).
- `manage_forage action=status` returns windrow moisture/quality/rainHits/status and cure advice (`src/farmbench/tools/registry-work-order-forage.ts:103-125`), so a careful agent can inspect cutting readiness directly. [[lat.md/crops#Crops and soil#Forage enterprise]]

## What is broken or missing for an AI agent

- **F-04 — the `forage` opportunity advertises the wrong lever.** Its `tool` is `manage_forage` (`profit-opportunities.ts:50`), whose only actions are `schedule`/`test`/`budget`/`status` (`registry-work-order-forage.ts:42-103`); `manage_forage` cannot sell. An agent following the labelled opportunity reaches a dead end.
- **F-04 — no RFV outcome or enabling sale tool in observation.** `buildSalesObservationSlices` has no forage/hay slice (`observe-views.ts:310-830`), so tested RFV, `pricePerKg`, lot ids and the exact `sell_forage` arguments are absent; the result appears only after the agent guesses `manage_forage action=status` or `get_inventory`.
- **F-04 — `sell_forage_byproduct` mislabels seed and byproducts as sellable** via `sell_forage` (`profit-opportunities.ts:333-336`); the tool rejects anything but hay/silage (`markets.ts:439-445`). [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
- `sell_forage` has a narrow fallback-schema entry (`input-schema-fallbacks.json`: `product`, `quantityKg`, `lotId`, `inventoryLotId`), but no required-argument alternatives in `registry.ts#REQUIRED_TOOL_ARGS`, so a provider caller is not guided to supply a lot id. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]

## How to fix

1. Point the forage opportunity (or a new one) at `sell_forage` when baled lots exist, and change `sell_forage_byproduct`'s label to "Sell baled forage" until real seed/byproduct paths exist.
2. Add a `forage` slice to `buildSalesObservationSlices` with lot id, `testedRfv`, `valueCents`, engine `pricePerKg`, `quantityKg` and `enablingTool: 'sell_forage'`.
3. Add required alternatives for `sell_forage` (`product`/`quantityKg`/`lotId`) in `REQUIRED_TOOL_ARGS`.

## Evidence

Source-verified: `observe-views.ts:73,310-830,1776`; `observe.ts:1249`; `profit-opportunities.ts:48-52,333-336,483-495`; `registry-work-order-forage.ts:42-125`; `markets.ts:439-445`; `input-schema-fallbacks.json` `sell_forage` entry; `registry.ts:256-260,337-355`. [[lat.md/tool-catalog#Tool catalog#Markets and logistics]] No fixed-seed probe result is available (F-07).
