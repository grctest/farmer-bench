# Stage 1 — Orientation

Question: does the agent see panel and structure condition at the outset?

## Design intent

`lat.md/enterprise-economics.md` treats panels/buildings as NAV-bearing structures; `lat.md/weather.md` supplies storm signals.

## What works (source-verified)

- `get_field_status` / `get_enterprise_status` expose energy sites with `capacityKw`, `conditionFactor` and structure references (`diversification.ts:488-563`).
- `observe.ts#buildObservation` publishes `structures[].condition`, `stormDamagePct`, `cause` and enabling tools (`observe.ts:1955-1963`).

## What is broken / missing for an AI agent

- No `effectiveCapacityKw` after damage; the agent sees nameplate capacity and a bare condition factor, not derated output.
- No per-structure blowout/fire history surfaced for prioritising repairs.

## How to fix

Publish `effectiveCapacityKw`, `lastStormDamageDay`/`cause` and `repair_structure` enabling tool in the structure view.
