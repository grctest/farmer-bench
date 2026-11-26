# Stage 2 — Housing and siting (best and worst)

**Stage verdict: Partially functional.** The generic species cap and stocking-density penalty are live, but the calibrated feedlot facility capacities (600-head CFO confinement barn / 1000-head open lot) are catalog-only and cannot be attached to a pen through any public tool.

## Evidence matrix

| Claim | Evidence class | Source | Finding |
|---|---|---|---|
| `HERD_HOUSING_CAPS.feedlot = 60` | source-verified | `src/farmbench/engine/livestock-constants.ts:7-15` | — |
| Density penalty live above 85% of cap | source-verified | `src/farmbench/engine/livestock-tick.ts:747-750` (→ `adjustedHealthPct` `:431-445`) | — |
| `HERD_CAPACITY_CAPS.feedlot = 60` enforced at buy | source-verified | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1044`, `:1156-1191` | — |
| Facility catalog rows 600 CFO / 1000 non-CFO | source-verified | `animals.json` `manure_facilities` rows `facility_beef_confinement_barn`, `facility_beef_open_lot` | — |
| Facility capacities read by live code | source-verified | `src/farmbench/engine/manure-management.ts:77-92` (`manureManagementStatus`), `:315-325` (`manureFacilityCapacity`) | — |
| Agent can bind a facility to a pen | source-verified (absence) | `buyLivestock` reads `housingId` `registry-livestock-sales.ts:1160` but `housingId` is absent from generated schema keys `input-schema-fallbacks.ts:422-571`; `create_housing` `tools/registry/housing.ts:688` takes arbitrary `capacityHead` `:152-169` | FL-06 |
| `create_housing`/`move_herd` enforce capacity | source-verified | `housing.ts:124-205`, `:700-706`; `checkHousingCapacity` `engine/housing.ts` | — |

## Full trace

- **Public tool / exact schema.** `buy_livestock` (schema as stage 1) accepts `housing` = `confined|range` only; `housingId` is consumed by the handler but not admitted by the generated schema. `create_housing` (`tools/registry/housing.ts:688`) admits `kind`, `capacityHead`, `condition`, acres/bedding/ventilation and creates a `state.housings` entry; `move_herd` (`:700`) assigns a herd with `HOUSING_FULL` / `FENCE_DOWN` rejection.
- **Registration / availability.** `create_housing`/`move_herd` domains `livestock`, phases `M/A/E`, no `available` predicate (`housing.ts:685-707`); `TOOL_REGISTRY` uniqueness at `tools/registry.ts:432-441`.
- **Dispatcher path.** Same as stage 1 (`dispatcher.ts:798` → `:1169` validate → `:1387` normalize → handler).
- **Handler.** `buyLivestock` selects `housingStruct` by `housingId` or existing herd's id `registry-livestock-sales.ts:1160-1166`; if found it calls `checkHousingCapacity(housingStruct, assigned, head)` (`:1172`), otherwise falls back to `HERD_CAPACITY_CAPS` (`:1185`). `invokeCreateHousing` `housing.ts:124-205` validates `isHousingKind` and positive integer `capacityHead`.
- **Engine mutation.** Pen condition feeds `herdDiscipline` / `winterRationForHousing` through `herd.housing` (`src/farmbench/engine/livestock.ts:381-390`) and `herdWelfare` (`src/farmbench/engine/livestock-welfare.ts:93-110`). Stocking pressure is computed in `advanceHerdForTick` `livestock-tick.ts:747-750` from `HERD_HOUSING_CAPS`, not from the pen's `capacityHead`.
- **Scheduler / Night caller.** `createLivestockSystem.run` (`livestock.ts:340`) called each tick via `runTick` (`tick.ts:99-101`) in standard system order `systems.ts:142-186`; density/health effects applied at night via `night` gate in `advanceHerdForTick`.
- **Persisted state + invariants.** `state.housings[]`, `herd.housingId`, `herd.housing`, `herd.conditionScore`, `herd.shelterKind`; invariant checks include housing occupancy/capacity in `invariants.ts` (state-level) and `assertHousingState` family.
- **Observation / alert.** `get_herd_status` reports `housing grade`, `bunk space`, stocking/occupancy (`foundation.ts:100-104`); `buildObservation` publishes pen health warn <70 / critical <40. Overstock surfaces via `HUSBANDRY_DISCIPLINE` notices (`livestock-tick.ts:612-625`).
- **Ledger / NAV.** No direct ledger posting for housing choice; condition/welfare reach `scoreFarmRun` through `livestockNavLines` and the environmental-quality condition adjustment (`scoring.ts:657-668`). MMP fees from `manureManagementStatus` are quoted in `get_mmp_status` (`tools/registry/compliance.ts:665`) but default feedlot facilities are absent (`manure-management.ts:56-66`).
- **Exact symbols.** `HERD_HOUSING_CAPS` `engine/livestock-constants.ts:7`; `HERD_CAPACITY_CAPS` `tools/livestock/registry-livestock-sales.ts:1044`; `checkHousingCapacity` `engine/housing.ts`; `manureManagementStatus` `engine/manure-management.ts:69`; `advanceHerdForTick` `engine/livestock-tick.ts:536`.
- **Evidence class:** source-verified (including schema-absence and caller-absence checks).

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | `buy_livestock`, `create_housing`, `move_herd` each registered once. |
| Reachable | Partial | Species cap reachable; facility ids not bindable (FL-06); `housingId` not in schema. |
| Executed | Pass | Buy/housing handlers mutate state; density penalty runs nightly. |
| Effective | Partial | Overstocking/pen condition change health; facility choice does not change manure handling or MMP AU for feedlot. |
| Observable & recoverable | Pass | Housing grade, occupancy, discipline notices, `HOUSING_FULL` code. |
| Settled & durable | Pass | State survives ticks; no double posting. |
| Repeatable & economical | Partial | Second pen can be created; facility-based compliance economics unavailable. |
