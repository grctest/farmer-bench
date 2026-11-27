# Stage 2 — Shock rolling

The shock lottery must be wired into the scored ruleset and draw seeded shocks from the catalog on a live caller.

## What works

- `[src/farmbench/engine/supply-shocks.ts#rollSupplyShocks]` (`supply-shocks.ts:216-234`) draws `uniform(seed,'supply.shocks',absoluteDay(year,day),'annual-<id>',0)` against each definition's `annual_probability`, and is called by `advanceSupplyShocks` at `:273-279`.
- `advanceSupplyShocks` (`:257-327`) rolls once per year, expires old records, creates commodity-specific records (`:289-305`), revalidates orders/contracts (`:316-324`) and appends notices (`:325`). `createSupplyShockSystem` (`:330-355`) wraps it as a tick system.

## What is broken or missing for an AI agent

- **The tick system is absent from the default ruleset.** `[src/farmbench/engine/systems.ts#catalogSystemOptions]` (`systems.ts:69-112`) returns no `supplyShocks` unless `rulesetId === 'realism_v1'` (gate at `:81-94`); `standardSystemNames`/`createStandardSystems` (`:136-153,157-211`) therefore omit it, and `createMarketSystem` is built with only `grainHandling` (`:193`) so its `options.supplyShocks` path (`market-system.ts:132-148`) is also unused. `[[lat.md/architecture#Rulesets and comparability]]`
- No fixed-seed `standard` artifact shows a rolled shock; the persona's entire edge is absent from the leaderboard configuration.

## How to fix

- Add a versioned run-config option that enables `createSupplyShockSystem` in `standard` without changing the leaderboard default; initialize the `supplyShocks` seam in opening state, bump the comparability hash, and add a seed-1 test asserting ≥1 catalog shock rolls in a 1460-tick year.

## Evidence

- `supply-shocks.ts:216-234,257-355`; `systems.ts:69-112,136-153,157-211`; `market-system.ts:132-148`.
- Probe unrun (EIO); gate verified by source caller chain.
