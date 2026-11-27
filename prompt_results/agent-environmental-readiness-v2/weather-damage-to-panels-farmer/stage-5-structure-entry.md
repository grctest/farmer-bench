# Stage 5 — Structure entry

Question: does a damaged structure reduce energy capacity, and can the agent order repair?

## Design intent

`lat.md/enterprise-economics.md#Diversified enterprises` records a conversion as a structure so NAV and forced-liquidation haircuts apply; `#Final energy settlement guards` publishes structure condition and settlement due day.

## What works (source-verified)

- `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` appends a `StructureState` with `condition: 100` and `resaleValueCents = capital * DIVERSIFIED_RESALE_SHARE` (`:663-673`); its id equals the `EnergySite.id` (`:634`), which is how settlement finds the structure (`settleEnergyContracts`, `:785-796`).
- Settlement derates generation linearly to zero: `energyCapacityFactor(condition) = clamp(condition/100, 0, 1)` (`diversified-enterprises.ts:120-123`), applied at `:796` and stamped as `lastSettledConditionFactor` at `:871`. `get_enterprise_status` publishes `condition` and `conditionFactor` (`tools/registry/diversification.ts:540-563`).
- Repair is exposed: `repair_structure` (`tools/registry/machinery-repair.ts:421`) uses the canonical valuation seam; storm notices name `repair_structure` or `repair_infrastructure_asset` (`infrastructure-assets.ts:858`).

## What is broken / missing for an AI agent

- `EnergySite.capacityKw` is immutable after installation (`diversified-enterprises.ts:643-646`); the effective capacity is computed only inside settlement. No status field shows `effectiveCapacityKw`, so an agent with a 40%-damaged site cannot read the derated kW without reproducing `energyCapacityFactor`.
- Storm damage sets `floodProtected: false` on every damaged structure (`infrastructure-assets.ts:804`), even for non-flood storms; this is a conservative reset but is undocumented for tool users.

## How to fix

- Publish `effectiveCapacityKw` and `estimatedSeasonKwhAtCondition` in `energySiteStatus`.
- Document or narrow the `floodProtected` reset to flood causes only.
