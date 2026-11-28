# Stage 5 — Structure entry

Question: does damaged structure reduce energy capacity?

## Design intent

`lat.md/enterprise-economics.md` defines field-to-energy capacity as a function of structure condition.

## What works (source-verified)

- `convertFieldToEnergy` (`:559-708`) appends a NAV-bearing structure and stores `capacityKw`/`performanceRatio`.
- Settlement derates by `energyCapacityFactor(condition)` (`:120`, applied `:796-801`), so a damaged site earns less.

## What is broken / missing for an AI agent

- Status publishes nameplate `capacityKw` and a bare `conditionFactor` but no `effectiveCapacityKw` or post-damage kWh estimate, so the agent cannot quantify the loss before deciding to repair.

## How to fix

Publish `effectiveCapacityKw = capacityKw * energyCapacityFactor(condition)` and estimated post-damage season kWh in `get_enterprise_status`.
