# Gate 1 — Triggerable and reachable

**Verdict: Pass (with gaps recorded in findings H1–H4, M2).**
Evidence class: `source-verified` for every row. No runtime probe.

## Required proof

Public `buy_livestock`, `manage_livestock`, health-programme, tank/cooler, milk-screen and Night paths reach every missed-milking, mastitis, cold-chain and hold case.

## Complete trace tuple

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool / action and schema | `buy_livestock` (species `dairy_cow`, head 6–40, optional `facilityId` `facility_dairy_freestall_medium/large`, `lactating`, `lactationDay`); `manage_livestock` actions `collect` (product `milk`), `treat`, `milk_screen`, `dry_off`, `breed`, `report_disease`, `standstill_status`, `depopulate`, `sell`; `manage_dairy` (order 94.5) actions `bind_tank`, `cool_tank`, `service_cooler`, `treat_mastitis`, `clean_spill`, `repair_fire`, `get_dairy_status`; `schedule_health_programme` / `run_herd_diagnostic` / `get_herd_health_status` (kinds `vaccinate,preg_check,lameness_score,fec,scc`); `sell_product`; `cull_livestock`; `get_herd_status`; `get_inventory` | source-verified |
| Registration / availability predicate | `manage_livestock`/`cull_livestock`/`schedule_health_programme`/`run_herd_diagnostic`/`sell_product` gated by `hasDomain(state,'livestock')`; `manage_dairy` resolves `herdId` to a `dairy_cow` row or returns `UNKNOWN_HERD`; `manage_livestock`, `manage_dairy`, health tools are phase `M/A/E`; Night paths unconditional | source-verified |
| Handler | `buyLivestock`; `manageLivestock` → `collect` (`registry-livestock.ts`), `milkScreenLivestock`; `dryOffLivestock` (`registry-livestock-husbandry.ts`); `manage_dairy` inline handler in `animal-care.ts`; `scheduleHealthProgramme`/`runHealthDiagnostic` (`herd-health-programme.ts`); `sellLivestockProduct` (`registry-livestock-sales.ts`) | source-verified |
| Engine mutation | collect: `milkAndBlock` + `milkComponentPricing` + `milkGrade`, creates inventory lot carrying frozen `scc`/`grade`/`netPriceMultiplier`/`origin`, updates `milkingsToday`/`missedMilkings`; `manage_dairy`: `cooler`, `tankTempC`, `mastitis`/`scc`/`treatments`, `incident`; Night `advanceHerdForTick`: `dairyTankTick`, `mastitisRiskFromMissedMilking`, `mastitisRiskFromBedding`, `mastitisSccUplift`, `advanceHerdDisease`→`applyDairyHpaiMilkHold`, `productUnitsPerHead`, `dumpedMilkLossCents` | source-verified |
| Scheduler / Night caller | `livestock` system `run` calls `advanceHerdForTick`; `coolerFailure = isEventActive(state.events,'cooler_failure',ticks) \|\| !powerAvailable(state)`; `machinery-system` calls `createDairyProductSpill`/`cleanDairyProductSpill` from machine spills; no work-order is needed for collection | source-verified |
| Persisted state | `HerdState`: `lactationDay`, `scc`, `mastitis`, `missedMilkings`, `milkingsToday`, `lastMilkingOrdinal`, `lastMilkYear`/`lastMilkDay`, `tankTempC`, `cooler`, `tankMachineId`, `milkHoldUntilTick`, `antibioticScreenPositive`, `treatments[]`, `incident`, `productUnits`, `milkFatPct`/`milkProteinPct`, `healthProgramme.tasks[]`; `InventoryLotState` milk lot with `milkFatPct`, `milkProteinPct`, `scc`, `grade`, `netPriceMultiplier`, `origin`; ledger; notices | source-verified |
| Observation / alert | `get_dairy_status` (tank, cooler, dumpShare, hold, scc, mastitis, missedMilkings, withdrawal); `get_herd_status`; `buildObservation` `qualityDetail.dairyTanks` from `bulkTankObservation`, `HerdObservation.milkHold`, `milk` components, `detail`; `enterpriseAlerts` `dairy:tank:<id>` (tankTempC > 3), `dairy:<id>:WARM`/`COOLER`, `dairy:<id>:dry_off`; `tankDumpNotice`; `get_herd_health_status` (`dueHealthTasks`, `healthProgrammeCoverage`) | source-verified |
| Recovery action | `manage_livestock action=collect` (resets `missedMilkings`), `action=treat`, `run_herd_diagnostic kind=scc`, `manage_dairy action=treat_mastitis` (vet fee + withdrawal), `action=cool_tank` (900c), `action=service_cooler` (4500c), `action=bind_tank`, `action=clean_spill` / `repair_fire` (600c/point), `action=dry_off`, `cull_livestock` + replacement `buy_livestock` | source-verified |
| Buyer / disposal gate | `sellLivestockProduct`: `livestockProductGateBlock` (hold, withdrawal, quarantine, standstill, clinical sick, deadstock), `milkOutletBlock` (shared SCC 750k reject, dumpShare >= 1 refused, `sharedOutletLotBlock`), `milkAndBlock` sale-side, `lotGradeHoldQuarantineBlock`; alternate outlets `donation`, `feed_diversion`, `custom_slaughter`, `insurance`, `salvage`, `collateral` | source-verified |
| Ledger / NAV settlement | collect posts balanced `inventory` / `livestock_sales` (`milkCollectValueCents`); sale posts `livestockSaleBookValueEntries`; Night full dump posts `losses`/`livestock_sales` (`dumpedMilkLossCents`); service / vet / CIP post balanced cash entries; `computeNav`/`forcedLiquidationNav`/`scoreFarmRun` read ledger-derived state | source-verified |
| Exact source symbol | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; `registry-livestock-sales.ts#buyLivestock`, `#sellLivestockProduct`; `registry-livestock.ts#manageLivestock`, `#milkScreenLivestock`; `registry-livestock-husbandry.ts#dryOffLivestock`; `tools/registry/animal-care.ts#animalCareEntries`; `engine/livestock-tick.ts#advanceHerdForTick`; `engine/livestock.ts#run`; `engine/dairy-operations.ts#milkAndBlock` | source-verified |

## Gate verdict detail

- All trigger families are reachable in the ordinary (herd-alive) case: missed milking (`missedMilkings`/`milkingsToday`), mastitis/SCC (`run_herd_diagnostic kind=scc`, `manage_dairy action=treat_mastitis`), cold chain (`cooler_failure` event, `!powerAvailable`, thermostat calibration lapse, `service_cooler`), hold (HPAI via `advanceHerdDisease`), screen (`manage_livestock action=milk_screen`), dry-off/lactation (`dry_off`, auto tick), spill/fire (`seedHerdIncidentsFromEvents`, `createDairyProductSpill`).
- Gaps that keep this gate from fully functional:
  - `H1` — herd-row-dependent gates are unreachable on an orphaned milk lot after the herd is culled / reaches zero head (`welfareHerds` is built from `state.livestock`).
  - `H3` — collection-time SCC refusal uses `sccLimit: 400`, a different threshold from the published `750` ladder.
  - `H4` — a warm herd's commingled load is not reliably caught at sale when a cool herd is present (head-weighted mean).
  - `M2` — `PARLOR_OVER_CAPACITY`/`PARLOR_BUSY` are reachable only with explicit `animalIds`; herd-mode collection requests `1` cow and `parlorSessionCows` is reset to `0` on every collect.

## Regressions for this gate

- **N-T1 (negative):** with a cow herd and no `milking_parlor`, `manage_livestock action=collect` returns `PREREQUISITE` naming `buy_machine`; no lot is created and `productUnits` is unchanged.
- **P-T1 (positive):** with a delivered `milking_parlor`, `manage_livestock action=milk_screen` on a clean herd and `action=collect product=milk` create one `milk` lot and post one balanced ledger pair.
