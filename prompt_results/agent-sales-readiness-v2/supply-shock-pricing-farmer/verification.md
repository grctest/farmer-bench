# Verification - supply-shock-pricing farmer

## Fixed evidence setup

- Seed: 42 (prompt suggests `--seed 1`; the brief fixes seed 42 for stated
  evidence). Ruleset: current single ruleset. Opening scenario: standard
  diversified farm. Horizon: 365 days.
- Runtime behaviour: **not re-probed**. No dispatcher probe or harness run was
  authorized, and the lat CLI is not installed.

## Verified in source

- `createSupplyShockSystem` is built and wired in the standard system set
  (`src/farmbench/engine/systems.ts:95-112`).
- `rollSupplyShocks` has a live caller in `advanceSupplyShocks`
  (`src/farmbench/engine/supply-shocks.ts:289-300`).
- `createSupplyShockRecord` is called for each rolled definition
  (`supply-shocks.ts:310-326`) and persists to `FarmState.supplyShocks`.
- `supplyShockPriceMultiplier` and `rationedSupplyQuantity` are applied on the
  input purchase path (`src/farmbench/engine/input-market.ts:731-758`), the quote
  tool (`src/farmbench/tools/registry/market-input-quote.ts:85-159`) and fuel
  pricing (`src/farmbench/engine/machinery.ts:1341-1346`).
- Supplier price shock constants fire on the fuel supplier policy
  (`input-market.ts:779-796`; `catalog/data/products/manifest.json:100-108`).
- `order_input` has no caller-price parameter; the quote is engine-derived
  (`src/farmbench/tools/registry/inputs.ts:395-418`).
- No output-commodity shock exists: the category union and catalog are
  input/infrastructure only, and `supplyShockReadContext` reports
  `salePriceEffect: 'none'`.

## Could not verify

- Whether a specific seed rolls a shock in a 365-day run (probabilistic; needs the
  harness).
- Actual cash/NAV deltas at seed 42 over 365 days.

## Commands / queries used

- `rg "createSupplyShockSystem|rollSupplyShocks|createSupplyShockRecord|supplyShockPriceMultiplier|rationedSupplyQuantity" src`
- `rg "supplier_strike|price_shock_events" src/farmbench/catalog/data`
- Direct reads of `supply-shocks.ts`, `input-market.ts`, `market-input-quote.ts`,
  `market-rhythm.ts`, `systems.ts`, `advanced-systems-state.ts`, `shocks.json`,
  `manifest.json`.

## Evidence-class summary

- source-verified: all mechanics above.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none.
