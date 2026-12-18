# Gate 4 - Propagating

Real callers must reach stored contents, livestock, covered machines,
automation, water, energy, neighbours and shared capacity.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `assign_herd_to_housing`, `lay_up_machine`, `store_grain`, `manage_livestock water`, `buy_automation`, `report_grid_outage`, `settle_energy_contracts`, `respond_to_incident`, `protect_flood_assets`. [source-verified] |
| Registration/availability predicate | Housing/livestock/machinery/energy domain entries as registered; `assign_herd_to_housing` is livestock-domain, `lay_up_machine` machinery, `store_grain` storage, `manage_livestock` livestock, `buy_automation` operations. [source-verified] |
| Handler | `housing.ts` (`assign_herd_to_housing`, `create_housing`), `machinery-logistics.ts#layUpToolEntry`, `storage.ts` (`store_grain`), `registry-livestock.ts` water action, `automation-assets.ts` via operations, `diversification.ts`, `emergency-response.ts`, `infrastructure.ts`. [source-verified] |
| Engine mutation | `barnCapacityLossHead` + `FAILED_BARN_CAPACITY_LOSS_HEAD` (20) reduce usable housing at move time; `create_housing` refuses a failed barn (`HOUSING_FULL`, enabling `repair_structure`) and caps caller housing at `floor(barn.capacity / HOUSING_SQ_FT_PER_HEAD)` (20); `coveredShedForNightLayUp`/`layUpCoverActive` gate shed cover and `applyMachineColdExposure` resumes condition loss when the shed fails; `failedStorageSpoilageFactor` multiplies Night grain shrink (up to 2x) and grades the lot; `waterSystemStatus` returns `supplyL` from pump service, freeze fraction and heater, and the herd tick applies a care/health penalty when reserves are short (`livestock-tick.ts#herdHasTickReserves`); `powerAvailable` gates automation rules (`automation.ts#runNightAutomations`), vaccine-fridge temperature (`herd-work.ts#checkVaccineFridge`), digester build (`diversified-enterprises.ts#buildDigester`), security devices (`farm-security.ts`) and the optional NAV power bucket; `settleEnergyContracts` prices structure condition through `energyCapacityFactor`. [source-verified] |
| Scheduler/Night caller | Scheduler Night -> `runNightAutomations`; labor Night -> herd work, incidents, greenhouse, water ops; market Night -> grain shrink; events -> storm/flood/outage. [source-verified] |
| Persisted state | Failed barn asset/`barn` condition; machine `laidUp`/`layUpStructureId`/cold-exposure stamps; lot `quantity`/`valueCents`/`grade`/`storageQuality.storageLossPct`; power outage/fuel; automation execution log `power_unavailable`; energy site `lastSettledKwhGenerated`/`lastSettledConditionFactor`. [source-verified] |
| Observation/alert | `HOUSING_FULL` with `failedBarns`, `NO_COVERED_SHED`, `MACHINE_COLD_EXPOSURE`, `SILO_HEATING`, `STOCK_WATER_FROZEN`/`WATER_SYSTEM_FAILED`/`STOCK_WATER_PUMP_FAILED`, `POWER_UNAVAILABLE`, `IRRIGATION_POWER_UNAVAILABLE`, greenhouse alerts, incident alerts. [source-verified] |
| Recovery action | `repair_structure`, `repair_infrastructure_asset`, `refuel_generator`, `manage_livestock water repair/thaw`, `manage_greenhouse service`, `respond_to_incident`, `protect_flood_assets`. [source-verified] |
| Buyer/disposal gate | Graded grain sale (`market-sale-paths.ts#settledLotPriceCents` / `GRADE_DISCOUNTS`); structure sale; energy settlement. [source-verified] |
| Ledger/NAV settlement | Housing/move has no cash; lay-up posts 8,500c/machine (`MACHINE_LAY_UP_COST_CENTS`); grain shrink posts `storage`/`heating` losses against inventory (`market-system.ts#postMarketRealizedLoss`); outage burns generator fuel; energy settlement posts cash/other income; incidents post losses. [source-verified] |
| Exact source symbol | `src/farmbench/engine/infrastructure-assets.ts#barnCapacityLossHead`; `power-system.ts#powerAvailable`; `infrastructure-assets.ts#failedStorageSpoilageFactor`. [source-verified] |
| Evidence class | source-verified |

**Verdict: PARTIAL.**

Proven live spread: barn -> housing capacity; shed -> lay-up cover ->
cold-soak condition; linked bin asset -> grain shrink/grade; pump/water ->
herd water/health; power -> automation/vaccine/site/security; energy structure
condition -> metered revenue; incidents -> unmitigated losses.

Not reached by a real caller:

- `perimeter_fence` -> `predationRisk`/escape/compliance: `predationRisk`
  reads herd controls, guardian herds, bedding and carcass hygiene, never the
  fence structure (F-12-05).
- Fuel contamination -> machines/workers: no producer of a contaminated lot
  or machine stamp, and the burn outlet does not consult the gate (F-12-06).
- Grid outage -> bulk-tank/flower-cooler cooling: `coolerFailure` comes only
  from the `cooler_failure` event (F-12-10).
- Protected structure condition -> protected yield/frost/climate: no reader
  (F-12-11).
