# Stage 3 — Shock record

The shock record must be real, commodity-specific and carry magnitude/duration; its creation helper must have a live production caller.

## What works

- `[src/farmbench/engine/supply-shocks.ts#createSupplyShockRecord]` (`supply-shocks.ts:21-70`) builds a `SupplyShockRecordState` with `shockId`, `category`, `status`, start/expiry dates, severity clamped to [0,1], `priceMultiplier`, `rationingPct`, `substitutes` and optional `affectedProductIds`; duration is seeded via `uniform(seed,'supply.shocks',absoluteDay,'duration',0)` within the catalog band (`:33-48`).
- v1's "unverified/no live caller" gap is fixed: it is called by `advanceSupplyShocks` at `:289-305`, with `affectedProductIds` derived from the product catalog. `catalog/supply-shocks.ts#parseSupplyShockCatalog` also has a live loader caller (`catalog/supply-shocks.ts:16`). `[[lat.md/events-markets#Supply shocks and competitors]]`

## What is broken or missing for an AI agent

- Record-level detail never reaches the agent: `get_supply_shocks` returns `supplyShockReadContext` summaries (`advanced-systems.ts:238-244`), and `buildObservation` has no shock block.
- The records do not exist at all in a standard run (Stage 2), so the helper's live caller is on a path the default ruleset never assembles.

## How to fix

- Surface `shockId`, `category`, `severity`, `priceMultiplier`, `rationingPct`, `affectedProductIds`, start/expiry in `get_supply_shocks` and the observation; ensure the creation path is enabled in the scored ruleset (Stage 2).

## Evidence

- `supply-shocks.ts:21-70,257-305`; `catalog/supply-shocks.ts:16`; `advanced-systems.ts:223-247`; `tests/unit/engine/ecosystem-markets-supply-shocks.test.ts:142-205`.
- Probe unrun (EIO); live caller verified by source.
