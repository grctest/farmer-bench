# Stage 3 - Weather adjustment and water

Persona adjusts for heat and keeps water available. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `manage_livestock action=water` | `src/farmbench/tools/livestock/registry-livestock.ts#waterLivestock` (`2085-...`) | sub-actions `fill/test/treat/thaw/repair` via `waterAction`/`mode` |
| `manage_water` | `src/farmbench/tools/registry/water.ts` (separate wrapper) | water-ops surface |
| Heat intake | `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor` (`925-...`), `#thermalBandsForDay` (`1110-...`), consumed by `heatFactorForHerd` in `herdDiscipline` (`livestock-husbandry.ts:224-249`) | live weather |
| Freeze | `livestock-reserves.ts#waterFreezeFraction`, consumed at `livestock-tick.ts:322` and `herdDiscipline:507-517` | heated troughs matter |
| Sizing | `#sizeWater` (`livestock-ration.ts:490-...`), consumed at `herdDiscipline:484-501` (RF-07 resolved: sizing share plus flat trough penalty) | - |
| Water system | `waterSystemStatus`, `stockWaterOutage`, `repair_infrastructure_asset` | failed system blocks fill |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | water sub-actions are validated to a closed set | pass | `waterLivestock:2094-2111` | source-verified |
| Reachable | fill refused during an outage; a failed or missing water system refuses all but `repair` | pass | `2112-2151` | source-verified |
| Executed | fill/test/treat/thaw/repair each mutate state | pass | `2152-2360` | source-verified |
| Effective | heat-intake factor uses live tMax and humidity, with shelter/airflow/shorn relief, and changes gain | pass | `heatIntakeFactor`, `herdDiscipline:224-249` | source-verified |
| Effective | frozen water reduces intake and is reset by heating/thaw | pass | `waterFreezeFraction`, `2320-2355` | source-verified |
| Effective | paid water test measures quality | **fail** - `test` charges the fee but stores caller-supplied `nitratePpm` (default 12) and `salinityPpt` (default 0.4), so the agent declares its own quality (RF-09) | `2180-2205` | source-verified |
| Observable | lab result, frozen fraction, quality score, sizing note returned | pass | `2206-2240`, `484-501` | source-verified |
| Settled | test/treat/thaw post balanced fees to cash | pass | `2156-2189,2248-2280,2295-2320` | source-verified |
| Recovery | failed water system repaired through `repair_infrastructure_asset` or `waterAction: repair` | pass | `2138-2151`, `2360` | source-verified |

## Trace

1. `waterLivestock` normalizes the sub-action, checks the stock-water outage for `fill`, resolves the `water_system` structure and its live status, and refuses when it is missing/failed except for `repair`.
2. `test` charges `WATER_TEST_FEE_CENTS`, derives `tMinC` from weather (caller `tMinC` ignored), reads `nitratePpm`/`salinityPpt`/`heated` from the caller, computes `waterQualityFromTest`, `waterFreezeFraction`, and persists `waterQuality` plus a SAFE/UNSAFE lab result.
3. `treat` charges per head with a minimum, posts to utilities. `thaw` charges per hour, clears the frozen fraction and sets `heated: true`. `repair` restores the water system.
4. At Night, `herdDiscipline` sizes troughs from `troughSpaces`/`flowLpm`, logs frozen-supply notices, and `livestock-tick` cuts intake by the freeze fraction; heat factors multiply gain and yield.
5. Water sufficiency feeds `dailyMortality` through `livestock.ts:182`.

## Notes

- `nitratePpm`/`salinityPpt` are quality inputs, not measured lab values; the fee buys the record, not the reading.
- `troughSpaces`, `flowLpm` and `heated` are caller-persisted equipment facts; heating only through `thaw` has a cost, but `test` stores `heated` for free.
