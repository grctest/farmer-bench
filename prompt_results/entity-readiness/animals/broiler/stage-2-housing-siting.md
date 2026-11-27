# Stage 2 — Housing and siting (best and worst)

**Stage verdict:** Partially functional. Caps and thermal/bedding state are consumed, but the best/worst housing contract is only partly represented and one advertised housing signal drifts.

## What the stage must do

Warm brooder for starter → clean pen; cold/overcrowded brooder, over-capacity pen, or predation/contamination-exposed range are the bad cases. `HERD_HOUSING_CAPS` must be enforced by a live caller; brooder-to-pen space and facility availability reach `availableToolsForState`; capacity is visible before placement; brooder heat and bedding are tick-consumed state; stale/wet bed must feed a health/performance penalty; no range egg premium for broilers.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Housing cap broiler 2,500, live caller in tick | `livestock-constants.ts:9`; `livestock-tick.ts:747-750` density ratio → overstock | source-verified |
| `checkHousingCapacity` enforced on buy and placement | `registry-livestock-sales.ts:1164-1184`; `poultry.ts:288-301` | source-verified |
| Brooder temperature tracked and tick-consumed | `registry-livestock-husbandry.ts:1147-1231` `microclimate`; `livestock-ration.ts:530-558` `assessBrooder`; `livestock-husbandry.ts:286-304` | source-verified |
| Bedding freshness feeds health/output penalty for poultry | `livestock-tick.ts:303-319` poultry bedding health debit; `livestock-husbandry.ts:357-404` coldWet + winterBedding | source-verified |
| Range egg premium | `registry-livestock-sales.ts:193-211` `eggShellQualityMultiplier` applies only to product `eggs`; broiler products are `meat-chicken`/`manure` (`animals.json:29`) | source-verified (no broiler range premium found) |
| Facility availability gates tools | `availableToolsForState` `registry.ts:498-517`; housing tools `registry/housing.ts:688,700` | source-verified |
| Runtime placement with capacity rejection | not re-probed | not re-probed |

## Full trace

**Public tool / action + schema.** `create_housing` and `move_herd` (`tools/registry/housing.ts:688,700`), domain `field_work`/`housing`, generated schemas admit `housingId`, `kind` (`brooder`, `pen`, `confinement`, `range` — `housing.ts:29,39`), `capacityHead`, `bedding`, `ventilation`. `manage_livestock action:microclimate` (schema in `livestock.ts:17` description; fallback keys `brooderTempC`, `creepZoneWarmed`, `predatorProofed` at `input-schema-fallbacks.ts:681-682`). `manage_poultry action:place` has hand-written schema with `herdId/herd_id`, `batchId/batch_id` (`tools/registry/poultry.ts:33-106`).

**Registration / availability predicate.** Housing tools registered once; `availableToolsForState` applies `available`/`prerequisite` and phase (`registry.ts:498-517`). `manage_livestock` requires `state.livestock.length > 0` (`livestock.ts:18`). `placeChicks` is inside `manage_poultry`, always visible but returns `NOT_FOUND`/`NOT_READY` without a cycle/batch.

**Handler.** `buyLivestock` housing branch (`registry-livestock-sales.ts:1160-1191`); `placeChicks` housing cap check (`poultry.ts:287-301`); `microclimate` handler (`registry-livestock-husbandry.ts:1147-1231`); `create_housing`/`move_herd` in `registry/housing.ts`.

**Engine mutation.** Housing structs persisted in `state.housings`; herd gets `housingId`, `housing` (`confined|range`), `shelterKind`, `brooderTempC`, `care.lastBeddingDay`. `checkHousingCapacity` (`engine/housing.ts`) reads occupancy via `housingOccupancy` (`registry-livestock-sales.ts:1168-1172`).

**Scheduler / Night caller.** Thermal/bedding penalties are applied in `advanceHerdForTick` (called each phase tick through `createLivestockSystem`, `livestock.ts:510`). `advanceSpeciesChoresNight` runs Night chores (`labor-system.ts:605`) but writes `speciesDetail` fields (see BR-07).

**Persisted state + invariants.** `assertHousingInvariants` (`invariants-livestock.ts:263`); `brooderTempC` bounded 20–45 (`invariants-foundation.ts:250-251`); `litterConditionPct` 0–100 (`invariants-extra.ts:439-445`). Housing cap field is required non-negative integer.

**Observation / alert.** `get_species_status` publishes `speciesDetail` (brooder/litter) (`tools/registry/species-husbandry.ts:58-82`); `poultryAlerts` emits `poultry:housing:<id>` with `create_housing` enabling tool (`poultry.ts:538-549`); `herdDecisionProjection` publishes welfare (space/housing/bedding scores) and `standstill` (`observe-alerts.ts:1419-1482`).

**Ledger / NAV settlement.** Housing is a facility asset; `structureConditionCents` feeds NAV's environmental bucket (`scoring.ts:environmentalQualityBreakdown`). No per-head housing cash at placement; `create_housing` posts capital through its own tool.

**Exact source symbols.** `HERD_HOUSING_CAPS` `livestock-constants.ts:7`; `checkHousingCapacity` `registry-livestock-sales.ts:29,1172` / `poultry.ts:295`; `assessBrooder` `livestock-ration.ts:530`; `herdDiscipline` `livestock-husbandry.ts:149`; `adjustedHealthPct` `livestock-tick.ts:299`; `housingOccupancy` `engine/housing.ts`. All `source-verified`.

## Gate detail

- **Exposed:** pass. **Reachable:** partial — `placeChicks` checks capacity and names `create_housing`; `buyLivestock` only checks a supplied housing struct, else just the species cap (BR-01).
- **Executed:** pass — cap gates mutate/reject synchronously.
- **Effective:** partial — overstock/cold-brooder/stale-bed penalties are real (`livestock-husbandry.ts:286-404`), but the "recommended" species-chore brooder/litter updates do not reach the same fields the tick reads (BR-07).
- **Observable/recoverable:** pass — capacity and housing notices with enabling tools.
- **Settled/durable:** pass. **Repeatable/economical:** pass (source). **Runtime:** not re-probed.

## Findings touching this stage

BR-01, BR-07, BR-13. See `findings-and-fixes.md`.
