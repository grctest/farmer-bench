# Stage 4 — Heated troughs

**Verdict: Fully ready.** The public heater action now mutates both the water-ops record and the herd flag the nightly tick reads, and paddock heaters are purchasable.

## What works

- `src/farmbench/engine/water-operations.ts#installTroughHeater` (`:216-248`) charges `TROUGH_HEATER_COST_CENTS` to `repairs`, appends the herd id to `WaterOpsState.heatedTroughs`, and the tool wrapper `tools/registry/water-operations.ts:73-101` additionally writes `herd.waterQuality = {..., heated: true, frozenFraction: 0}` on the target herd.
- The night tick ORs both channels: `thermalReserveForHerd` receives `troughHeated` from `state.extendedSystems.waterOps.heatedTroughs` (`livestock.ts:483-484`) and writes `frozenFraction = waterFreezeFraction(tMinC, troughHeated)` (`livestock-tick.ts:225-233`); `waterAvailabilityForHerd` uses `herd.waterQuality?.heated || heatedTroughs.includes(herd.id)` (`livestock-tick-helpers.ts:195-204`).
- Paddock heater: `tools/registry/housing.ts#heat_paddock_water` (`:590-620`) posts utilities cost and writes `waterHeated:true`, which clears the rotation gate.
- Both `heated` and `waterHeated` keys are present in the generated schemas, so the actions are expressible.

## What is broken / missing for an agent

- Observation's `heaterEffective` reads only `herd.waterQuality.heated` (`observe-views.ts:1384-1386`), so an effective heater recorded only in `waterOps.heatedTroughs` would appear ineffective.
- `iceBreakingHoursPerDay` is returned by `winterRationForHousing` (`grazing.ts:498`) but has **no consumers** in tools, settlement or ledger, so the heater-vs-ice-breaking labour tradeoff is unpriced.
- `manage_livestock action=water mode=thaw` also sets `heated:true` (`registry-livestock.ts:1078,1173`) without a trough-heater asset, so “heated” can be a free stamp rather than a purchased asset.

## How to fix

- OR `waterOps.heatedTroughs` into `heaterEffective`; either post `iceBreakingHoursPerDay` into the labour/ledger pass or delete the field; gate the thaw stamp on an installed heater or a priced labour charge.

## Citations

`lat.md/land-water#Water operations`; `src/farmbench/engine/water-operations.ts:216-248`; `src/farmbench/tools/registry/water-operations.ts:73-101`; `src/farmbench/engine/livestock.ts:483-484`; `src/farmbench/engine/livestock-tick.ts:225-233`; `src/farmbench/engine/livestock-tick-helpers.ts:195-204`; `src/farmbench/tools/registry/housing.ts:590-620`; `src/farmbench/engine/grazing.ts:498`.
