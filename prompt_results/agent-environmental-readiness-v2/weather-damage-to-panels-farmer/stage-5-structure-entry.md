# Stage 5 — Structure entry (panel-damage farmer)

Verdict: **Works with a visibility gap** (`F-05`).

## What works

- **[S]** `diversified-enterprises.ts#convertFieldToEnergy:559+` records an energy site as both field `energyUse` and a structure; settlement derates revenue by `energyCapacityFactor(structure.condition)` (`:796-801`), so a damaged panel earns less (`lat.md/enterprise-economics.md#Diversified enterprises`).
- **[S]** Structure condition is stamped canonically by the storm/flood paths (`infrastructure-assets.ts:1043,1457`).

## What is broken / missing for an AI agent

- **[S]** `F-05`: `get_enterprise_status` publishes `capacityKw` and `conditionFactor` (`diversification.ts:550-557`) but not `effectiveCapacityKw` or an estimated post-damage kWh figure. The agent cannot size repair value from the status tool.
- **[S]** Because `F-02` makes damage event-wide rather than swath-local, the structure entry can reflect damage a field never received.

## Fix

Add `effectiveCapacityKw` and estimated kWh to the status row; resolve swath-local damage first.

## Evidence

[S] `src/farmbench/engine/diversified-enterprises.ts:559+,796-801`, `src/farmbench/tools/registry/diversification.ts:550-557`, `src/farmbench/engine/infrastructure-assets.ts:1043,1457`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works with gap (`F-05`)** against current source: stage 'Structure entry'. Governing symbols re-verified in `src/`: `COLD_STORE_FLOOD_DAMAGE_FACTOR`, `COLD_STORE_FLOOD_PROTECTION_FACTOR`, `fieldInfrastructureServiceFactor`. Leading caveat: [High] the hail swath reaches crops but not panels, and fire damage still bypasses the canonical resale write.
