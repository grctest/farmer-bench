# Stage 5 — Stocking (pasture-grazing farmer)

## Stage verdict

**Partially functional.** Animal-unit conversion, aggregate pasture acres, density and condition/mortality penalties run in the livestock tick, but the density is not observable through a status view and is not tied to leased AUM in the handler.

## Scope

Animal-unit conversion, aggregate pasture acres, sustainable density, condition penalty and mortality uplift into the livestock tick; enforceable and observable rather than caller-labelled.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `assign_pasture`/`manage_pasture` M/A/E; no density tool | source-verified |
| Provider schema / aliases | Acres from field binding or `animalUnitMonths` conversion in `lease_pasture` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `leases.ts:575-585` converts AUM to acres; `registry/housing.ts#invokeAssignPasture` writes `pastureAcres` | source-verified |
| Engine mutation | `src/farmbench/engine/housing-grazing.ts#AU_PER_HEAD_BY_SPECIES`, `#stockingDensityAuHa`, `#overstockingConditionPenalty`, `#overstockingMortalityUplift` consumed by `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | source-verified |
| Scheduler / Night caller | `advanceHerdForTick` nightly | source-verified |
| Persisted state / invariants | Herd head, field `pastureAcres`; `assertStateInvariants` | source-verified |
| Observation | No density readout in `observe-views.ts`; `get_field_status` returns raw acres only | source-verified |
| Ledger / NAV / scoring | Condition/mortality effects reach `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` through scoring | source-verified |

## Positive path

A herd within the leased acreage gets neutral density; overstocking raises `overstock` in the tick, applying a condition penalty and mortality uplift through the shared sufficiency path.

## Negative / guard path

`assign_pasture` accepts any acres up to 100,000 without cross-checking leased AUM or herd demand, and density is not published, so an agent cannot see the overstocking threshold before a mortality event.

## Citations

`src/farmbench/engine/housing-grazing.ts#AU_PER_HEAD_BY_SPECIES`, `src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa`, `src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty`, `src/farmbench/engine/housing-grazing.ts#overstockingMortalityUplift`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- PG-81-4 — Medium — publish a density/stocking view in `observe-views.ts` driven by `stockingDensityAuHa` and leased acres.
- PG-81-5 — Medium — tie assigned pasture acres to the leased `animalUnitMonths`/acres so a caller cannot label arbitrary acres.
