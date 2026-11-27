# Stage 5 — Tool exposure

Check: Can the agent invoke storage and drying tools through the public dispatcher before a sale?

## What works

The registry exposes `manage_storage`, `store_grain`, `store_root_crop`, `hold_produce` and `configure_root_store` (`src/farmbench/tools/registry/storage.ts:1506,1538,1864,2163,2260`). Drying and regrading occur inside the `store_grain` dry-batch path (`storage.ts:707-724,899-920`) and `estimateDrying` is called at `:1375`. Saleable-lot rows carry `enablingTool: 'sell_spot'` (`observe-views.ts:679`). [[lat.md/tool-catalog#Markets and logistics]]

## What is broken or missing for an AI agent

There is no standalone `dry_lot` tool; an agent must route through `store_grain`, which requires an available dryer destination (`storage.ts:690-703`) and can refuse with `UNSAFE_STORAGE`. That gate is not advertised in the grain observation.

## How to fix

Add a `dry_lot` convenience entry that reports the required destination/capacity up front, or include `dryerAvailable` in the observation.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
