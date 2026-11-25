# Stage 1 — Orientation

The agent must see active shocks and current fuel/fertilizer quotes before committing to a sale or input order.

## What works

- `get_supply_shocks` is registered (`tools/registry/advanced-systems.ts:223-247`) and returns `supplyShockReadContext`: `active`, `expired`, `severity`, and optional `rationingPct`/`priceMultiplier` per requested category/product (`:194-231`).
- `get_input_market` is now state-derived: it reads catalog products, supplier policies and `activeSupplyShocks(state.supplyShocks?.records, ...)` and returns per-product quotes plus `activeShocks` (`tools/registry/markets.ts:1211-1258`) — v1's "echoes caller args" gap is fixed.
- `saleableLots` observation exposes live engine quotes with `enablingTool:'sell_spot'` (`observe-views.ts:325-375`). `[[lat.md/tools#Observations]]`

## What is broken or missing for an AI agent

- In the default `standard` ruleset `state.supplyShocks` is undefined (Stage 2), so both tools report empty shock context; there is no way to distinguish "shocks off" from "no shocks rolled" in the observation.
- `buildObservation` has **no input-price or supply-shock block** (no `supplyShock` field in `observe.ts`/`observe-views.ts`), and `get_supply_shocks` returns summaries only, not record-level category/magnitude/affected products/duration.
- The tool description now honestly says shocks apply to input orders/fuel/contractor rates, **not crop sale prices** (`advanced-systems.ts:231-232`), which defeats the persona's stated sale lens by design.

## How to fix

- Add a bounded `inputMarket`/`supplyShock` observation slice with `shockExposureEnabled` and alerts naming `get_supply_shocks`/`order_input`; surface record-level detail; decide and document whether sale-price shocks are in scope.

## Evidence

- `advanced-systems.ts:223-247`; `market-rhythm.ts:194-231`; `tools/registry/markets.ts:1211-1258`; `observe-views.ts:325-375`; `systems.ts:69-112`.
- Probe unrun (EIO); empty shock context verified by ruleset gate, not runtime.
