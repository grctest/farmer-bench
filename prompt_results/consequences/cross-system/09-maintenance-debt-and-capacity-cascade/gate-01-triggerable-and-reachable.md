# Gate 1 — Triggerable and reachable

## Required proof

A public tool, work order, Night accrual or persisted-state path reaches each deferral, breakdown and parts delay; helper-only cases do not count.

## Trace tuple — dealer / yard repair (`repair_machine`)

| Element | Value |
|---|---|
| Public tool / schema | `repair_machine` (`order: 46`, `domain: 'machinery'`, `action: 'repair'`, `phase: 'M/A/E'`, `Type.Object` `{ machineId, conditionGain 1..100 default 20, vendor dealer|yard, workerId, express }`), `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` |
| Registration / availability | Spread into `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts`), included in `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; `providerVisibleTools()` keeps it (`placeholder !== true`, `agentSafe !== false`); `availableToolsForState` filters only by phase (no prerequisite, no `available` predicate), so it is reachable in any farm state |
| Handler | `repairToolEntries[0].tool.invoke` — resolves `machineId`, rejects unknown / full-condition / already-pending (`REPAIR_ALREADY_PENDING`) / already-settled (`ALREADY_SETTLED`) / `INSUFFICIENT_CASH` / `PARTS_UNAVAILABLE`; calls `machineRepairQuote`, `repairMachine`, `postOnceKeyedLedgerEntry` |
| Engine mutation | `repairMachine(machine, conditionGainApplied, costCents)` → `withRecomputedResale`; sets `outOfService`, `readyTick = readyTickAfterDays(ticks, days)`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `repairResumeWorkOrderIds` |
| Scheduler / Night caller | `createMachinerySystem` → `completeReadyRepairs` clears `outOfService` and resumes persisted `repairResumeWorkOrderIds` when `readyTick <= ticks`; `repair_machine` itself is the public mutation |
| Persisted state | machine fields (condition, resaleValueCents, engineHours, outOfService, readyTick, repair*), ledger `postings` with once-key, `finance.cashCents` |
| Observation / alert | `get_machinery_status` (`phase: '*'`) publishes condition, readyTick, partsStatus, repairTimeDays, repairVendor, repairResumeWorkOrderIds; `MACHINE_GROUNDED` / `MACHINE_BREAKDOWN` notices map to `repair_machine`; `REPAIR_COMPLETED` maps to `activate_work_order` |
| Recovery action | `repair_machine` itself, plus `schedule_maintenance` (E), `manage_shop`, `lay_up_machine`, `sell_machine` |
| Buyer / disposal gate | Sale is separate (`sell_machine`); repair does not gate on sale |
| Ledger / NAV settlement | `repair_machine` posts `repairs` debit = `partsCents + labourCents`, `cash` credit = `labourCents`, `inventory` credit = `partsCents` (if any), once per `repairLedgerOnceKey`; NAV reads written `resaleValueCents` |
| Source symbols | `machinery-repair.ts#repairToolEntries`, `registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState` |
| Evidence class | source-verified |

## Trace tuple — shop parts / jobs (`manage_shop`)

| Element | Value |
|---|---|
| Public tool / schema | `manage_shop` (`order: 112.1`, `domain: 'machinery'`, `phase: 'M/A/E'`, actions `due|order|open|complete|upgrade|status`), `src/farmbench/tools/registry/shop.ts#shopToolEntries` |
| Registration / availability | Included in `TOOL_REGISTRY` (`...shopToolEntries`); provider-visible; any state |
| Handler | `shopToolEntries[0].tool.invoke` → `orderParts`, `openRepairJob`, `completeRepairJob`, `upgradeShopBayHours`, `maintenanceDue`, `shopAlerts`, `shopFor` |
| Engine mutation | `orderParts` deducts cash, appends/updates `shop.parts` with `arrivesDay`; `openRepairJob` decrements part, sets `outOfService`, `readyTick`, `workshopJobId`, appends `shop.jobs`; `completeRepairJob` heals condition (+20), resets `lastServiceEngineHours`/`odometerKm` for service jobs |
| Scheduler / Night caller | `createMachinerySystem#completeReadyRepairs` clears `outOfService` at `readyTick` (not job-complete aware — F6); `observe-views.ts` merges `shopAlerts(state)` |
| Persisted state | `extendedSystems.shop.{parts,jobs,bayHours}`, machine downtime stamps, ledger |
| Observation / alert | `manage_shop action=due|status`; `shopAlerts`: `shop:due:*`, `shop:ready:*`; notices mapped to `schedule_maintenance` / `manage_shop` |
| Recovery action | Reachable |
| Buyer / disposal gate | Not on shop path |
| Ledger / NAV settlement | `pay()` posts `repairs` debit / `cash` credit at order/open; completion books 0 |
| Source symbols | `shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`, `#maintenanceDue`; `registry/shop.ts#shopToolEntries` |
| Evidence class | source-verified |

## Trace tuple — scheduled service (`schedule_maintenance` + Night)

| Element | Value |
|---|---|
| Public tool / schema | `schedule_maintenance` (`order: 47`, `phase: 'E'`, `{ machineId }`), `src/farmbench/tools/registry/machinery.ts` |
| Registration / availability | `TOOL_REGISTRY`; provider-visible; phase `E` only; handler rejects `SERVICE_NOT_DUE` unless `machineServiceOverdue` or `odometerKm >= MACHINE_SERVICE_DISTANCE_KM` |
| Handler | sets `maintenanceScheduled = true`, reports `machineMaintenanceCostCents` |
| Engine mutation | `runScheduledMaintenance` (Night, `clock.phase === 'night'`) also auto-schedules every machine with `machineServiceOverdue` that is not `outOfService`; posts `repairs`/`cash`, heals to 100, resets `lastServiceEngineHours = engineHours`, `odometerKm = 0`; on short cash writes `MAINTENANCE_DEFERRED` |
| Scheduler / Night caller | `createMachinerySystem` → `if (clock.phase === 'night') next = runScheduledMaintenance(next)` |
| Persisted state | `maintenanceScheduled`, `lastServiceEngineHours`, `odometerKm`, `condition`, `resaleValueCents`, ledger |
| Observation / alert | `SERVICE_DUE` notice (maps to `schedule_maintenance`), `get_machinery_status` `hoursUntilService`/`dueInKm`; `shop:due:*` |
| Recovery action | Reachable |
| Buyer / disposal gate | none |
| Ledger / NAV settlement | balanced `repairs` debit / `cash` credit once per scheduled Night; skipped (no post) when `costCents > cash` |
| Source symbols | `machinery.ts#machineServiceOverdue`, `#machineHoursUntilService`, `#machineMaintenanceCostCents`; `machinery-system.ts#runScheduledMaintenance` |
| Evidence class | source-verified |

## Trace tuple — deferred-upkeep debt (public ledger + Night accrual)

| Element | Value |
|---|---|
| Public tool / schema | `defer_upkeep` (`order: 25`, `{ itemId, category, hours, materialsCostCents|costCents, debtPoints, dueStartDay, dueEndDay, kind, consequenceIfDeferred }`), `get_upkeep`, `complete_upkeep`; `src/farmbench/tools/registry/finance.ts` |
| Registration / availability | `TOOL_REGISTRY` via `financeToolEntries`; provider-visible; `defer_upkeep` and `complete_upkeep` phase `M/A/E`, `get_upkeep` phase `*`; no state prerequisite |
| Handler | `defer_upkeep` upserts an `UpkeepItem` with `status: 'deferred'`, `deferredFromDay = state.clock.day`; `complete_upkeep` marks `done`, posts `repairs` + `labor` debit / `cash` credit from caller-defined `hours`/`materialsCostCents` |
| Engine mutation | `applyUpkeepDeferredAccrual` (first Night) writes `programsState.funds['upkeep_accrual_tick:y:d:phase']`, `..._total:y`, `..._cap:y` and posts `repairs` debit / `cash` credit; `postUpkeepTimeWeightedAccrual` posts an additional `repairs`/`cash` (no marker — F1) |
| Scheduler / Night caller | `createFinanceSystem#run` (night only) → `upkeepReserveNight` → `applyUpkeepDeferredAccrual` then `postUpkeepTimeWeightedAccrual` |
| Persisted state | `state.upkeep.items`; `programsState.funds` keys |
| Observation / alert | `UPKEEP_DEBT_ACCRUAL` notice; `get_upkeep`; `v6.upkeep` (misreads `status` — F4); no enabling tool on the notice (F5) |
| Recovery action | `complete_upkeep` (clears debt, posts real labour + materials) |
| Buyer / disposal gate | not on this path |
| Ledger / NAV settlement | `repairs` debit / `cash` credit; `assetDebtHaircutPct` is advisory-only in observation (not NAV) |
| Source symbols | `finance-upkeep.ts#applyUpkeepDeferredAccrual`, `UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP`; `upkeep.ts#postUpkeepTimeWeightedAccrual` |
| Evidence class | source-verified |

## Trace tuple — breakdown, cold exposure, lay-up, fuel reserve, sale

| Path | Public action | Caller | Reachability verdict |
|---|---|---|---|
| Wear / breakdown | no direct toll; `createMachinerySystem` rolls per tick on active orders (`rollBreakdown`, `breakdownHazard`, `machineBreakdownProbability`) | Night+interactive tick via `runTick` | reachable through any working order; `machineBreakdownProbability` (≤0.6) and hazard (≤0.25) verified |
| Cold exposure | `lay_up_machine` / `unlay_machine` | `applyMachineColdExposure` Night; opening fleet is `winterExposureEligible`/fuel-regime | reachable; cold loss bounded by `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` 6 |
| Fuel dry / low reserve | `refuel` | `fuelBurnAgainstReserve` in machinery-system; `FUEL_RESERVE_LOW` notice | reachable when a machine is refuelled into the fuel regime |
| Replacement / sale | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`, `buy_machine`, `lease_machine` | respective handlers | reachable; `sell_machine` ignores caller price; lien guard blocks pledged units |
| Capacity loss | `get_action_capacity` (phase `*`) reads `capacityResourcesForState` | `runScheduler`/`get_action_capacity` | reachable; `DEFAULT_CAPACITY_RESOURCES` used only when fleet list empty |

## Verdict

- **Triggerable and reachable: Functional** (with one divergence: the prompt's "shop repair with missing parts" cannot be opened — `openRepairJob` refuses `INSUFFICIENT_INVENTORY` instead of booking a parts delay; parts delay exists on the dealer `repair_machine`/`orderParts` paths).
- No helper-only / zero-caller maintenance claim was accepted as implemented.
- Evidence class: source-verified (no runtime probe).
