# Stage 2 — Outage report

Question: can the agent report an outage, and is it bounded and modelled?

## Design intent

`lat.md/land-water.md` defines a bounded grid outage with generator continuity.

## What works (source-verified + runtime-probed)

- `power-system.ts#reportGridOutage` (`:167-196`) validates `1 <= days <= MAX_OUTAGE_DAYS` and sets `gridUp: false`, `outageDaysRemaining`, `cause`. Tool registered at `operations.ts:966-992`.
- `MAX_OUTAGE_DAYS = 30` (`:103`); `reportStormGridOutage` (`:309`) maps storm severity to days. **Runtime-probed:** `stormOutageDays('storm',1)=4`, `MAX_OUTAGE_DAYS=30`.

## What is broken / missing for an AI agent

- **F-04:** calling `report_grid_outage` while already out overwrites `outageDaysRemaining` with no guard (`power-system.ts:174-195`), silently extending or shortening the outage.
- **F-03:** two probabilities (catalog 0.2 vs hardcoded 0.25) both fire independently and are not reconciled.

## How to fix

Add an `ALREADY_OUT` guard returning remaining days; publish a single combined outage probability.
