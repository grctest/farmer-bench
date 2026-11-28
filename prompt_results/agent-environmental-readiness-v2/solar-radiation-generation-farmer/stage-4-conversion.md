# Stage 4 — Conversion

Question: does converting a field to energy actually change state and capacity?

## Design intent

`lat.md/enterprise-economics.md#Diversified enterprises` defines field-to-energy conversion as a capital decision creating a metered generating structure.

## What works (source-verified)

- `diversified-enterprises.ts#convertFieldToEnergy` (`:559-708`) is a real mutation: posts capital and decommission liability, stamps `energyUse`, appends a NAV-bearing structure, computes `capacityKw` from `ENERGY_METER_PROFILES[technology].capacityKwPerAcre` (`:644-646`) and stores `performanceRatio`.
- The public `convert_field_to_energy` tool has a hand-written schema including `acres` (`diversification.ts:143-171`).
- `energyCapacityFactor(condition)` (`:120`) derates output by structure condition.

## What is broken / missing for an AI agent

- Result data does not expose a forward projected kWh or the condition-aware effective capacity, so the agent cannot judge whether conversion pays back under the current season's radiation.
- No tool exposes a partial-season conversion (the settlement side integrates a full year — see stage 5).

## How to fix

Return `effectiveCapacityKw`, projected season kWh and payback estimate from the conversion result.
