# Consequence audit — maintenance debt and capacity cascade

Source-first audit for `prompts/consequences/cross-system/09-maintenance-debt-and-capacity-cascade.md`. Re-derived from the current tree at commit `412ab859d65ce51726a7d079937577f6f7ede4d6` on 2026-12-28. No runtime probe was run (not authorized by the prompt); every behavioural claim below is `source-verified` or `committed-artifact` and is labelled with its evidence class.

## Scope

Deferred upkeep and maintenance debt → failed/degraded machine → paused work order → lost shared crew/machine/truck capacity → replacement decision → debt carried into the next crop year. Crop, finance and weather systems are traced only as coupling paths. Not subject to audit: profitability of the farm, market pricing, crop agronomy beyond the missed-window link.

## Run identity

| Setting | Value |
|---|---|
| Seed | `1` default; repeat plan seeds `2` and `3` |
| Ruleset | `standard` |
| Opening scenario | canonical `standard` (`buildStartingState`) |
| Observability / detail | `full`; livestock detail `herd` |
| Perturbation | `baseline` |
| Difficulty / stance | `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for deferred-upkeep debt, replacement lead time and year-boundary claims |
| Upkeep-accrual Night observer | would use `realism_v1` per prompt; current source does **not** ruleset-gate the accrual (see F6) |
| Runtime probe | not performed; no fixed-seed dispatcher probe was authorized |

Opening fleet baseline (catalog `src/farmbench/catalog/data/equipment.json#starting_fleet`, machine ids equal catalog `equipmentId`): `utility_tractor_75` (condition 65, 3,200 h), `row_crop_tractor_150` (55, 5,800 h), `planter_8row` (65, no engine clock), `combine_class7` (60, 4,100 h), `grain_header_20ft` (60), `corn_header_8row` (60), `grain_truck_25t` (60, 6,500 h), `sprayer_pull_60ft` (60), `chisel_plow_12ft` (60), `field_cultivator_15ft` (60). All open with `lastServiceEngineHours = engine_hours`, `winterExposureEligible: true`, and a full fuel tank where the catalog publishes capacity.

Instance ids: machine ids above; work-order ids are `WO-0001` onward (`allocateWorkOrderId`); dealer/breakdown repair job ids are `WS-<machineId>-<tick>`; tool repair jobs `WS-R-<machineId>-<tick>` (`repair_machine`); shop repair jobs `JOB-<year>-<day>-<seq>` (`manage_shop action=open`); part ids from `SHOP_PARTS` (`oil_filter`, `drive_belt`, `hydraulic_hose`, `bearing`, `shear_pin`). Catalog `equipmentId` and instance `machineId` coincide for opening units; purchased units get `M-<seq>` instance ids distinct from `equipmentId`.

## Evidence classes

- **source-verified** — read from the current `src/` tree; symbol and caller chain confirmed by code inspection.
- **committed-artifact** — a checked-in test/fixture/base­line you can inspect without running it; not re-executed in this pass.
- **runtime-probed** — would require an authorized fixed-seed dispatcher probe; none was authorized, so no claim carries this class.
- **historical** — a prior `prompt_results/` audit; used only as a lead, never as current proof.

This report and its findings use `source-verified` and `committed-artifact` only. No tests, lint, typecheck, `lat check`, full checks or live providers were run.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** Every maintenance/capacity surface is reachable through a public tool or Night pass and the core chain (wear → hazard → breakdown → order pause → capacity loss → paid repair → valuation → ledger) is wired. Six source-verified defects weaken or bypass published bounds and observability: F1 (time-weighted upkeep accrual re-posts nightly and bypasses the annual cap), F2 (caller-supplied upkeep debt/cost authority), F3 (deferredFromDay has no year stamp so the time-weighted accrual resets at rollover), F4 (`v6.upkeep` misreads `UpkeepItem`), F5 (`UPKEEP_DEBT_ACCRUAL`/`MAINTENANCE_DEFERRED` notices drop their enabling tool), F6 (`completeReadyRepairs` clears shop-job downtime before `completeRepairJob` heals).
- **Economic result: not re-probed.** Source shows the repair/sale/auction/NAV seam consumes state-derived condition, hours and age and posts integer-cent double-entry ledger entries exactly once for repair; but the deferred-upkeep accrual can overcharge by up to 7× within a week (F1) and falls outside the 53-week annual cap, so the published debt bound is not what a run actually experiences.

## Maintenance-surface coverage matrix

| Surface / authority | Required coverage | Debt or failure signal | Capacity and settlement focus | Verdict |
|---|---|---|---|---|
| Wear and service `src/farmbench/engine/machinery.ts#applyMachineWear`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#MACHINE_SERVICE_INTERVAL_HOURS` (100), `#MACHINE_SERVICE_DISTANCE_KM` (500) | engine hours, odometer, service interval, fuel reserve | `machineHoursUntilService`, `machineServiceOverdue`, `SERVICE_DUE` notice | wear persists through rollover and lowers resale/collateral value via `withRecomputedResale` | **Complete** — source-verified; overdue is auto-serviced at Night when cash allows (`runScheduledMaintenance`) |
| Breakdown and gating `machinery.ts#breakdownHazard`, `#rollBreakdown`, `#machineGrounded` (<40), `#machineWorkRateFactor`, `#coldStartFailureRisk`, `#FUEL_TANK_RESERVE_L` (5), `#fuelBurnAgainstReserve` | condition, neglect, cold start, out-of-service | `machineBreakdownProbability` (cap 0.6), `paused_operator` machine breakdown / grounded / dry tank | broken unit or any half of a tractor/implement pair pauses the order and removes a serviceable slot | **Complete** — hazard caps verified; one pause kind (`paused_operator`) cannot auto-resume |
| Repair / parts `machinery.ts#repairMachine`, `#repairQuoteCents`, `#dealerRepairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`; `shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`, `#maintenanceDue` | dealer vs shop quote, parts, bay, downtime | `WS-…` / `JOB-…`, `partsStatus`, `readyTick`, `repairTimeDays` | bounded condition gain, once-only charge, residual damage and history | **Partially functional** — shop `open` refuses missing parts rather than queuing a parts delay; `completeReadyRepairs` clears shop downtime before the job completes (F6) |
| Tool reachability `tools/registry/machinery-repair.ts#repairToolEntries`; `registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState` | public repair, shop and maintenance actions | `repair_machine`, `manage_shop`, `schedule_maintenance`, `get_machinery_status`, `lay_up_machine`, `sell_machine` | no configuration-only helper counts as implemented recovery | **Complete** — all are non-placeholder `machinery` entries, phase-filtered only |
| Deferred-upkeep accrual `finance-upkeep.ts#applyUpkeepDeferredAccrual`, `UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP` (53), `ledger.ts#postLedgerEntry`; `upkeep.ts#postUpkeepTimeWeightedAccrual` | realism_v1 Night accrual, debt points, marker | `UPKEEP_DEBT_ACCRUAL` notice, `programsState.funds` tick/total/cap keys | once-per-tick debit to `repairs` capped at 53 weeks/year, no unbounded debt, survives rollover | **Not functional** — flat accrual is capped and tick-keyed; the time-weighted accrual is uncapped, not tick-keyed and re-posts nightly (F1), and `deferredFromDay` loses its year at rollover (F3) |
| Scheduler and capacity `scheduler/capacity.ts#capacityResourcesForState`, `DEFAULT_CAPACITY_RESOURCES`; `scheduler/index.ts#createSchedulerSystem`; `scheduler/work-orders.ts#advanceWorkOrder`, `#completeWorkOrder` | crew, machine slots, serviceable delivered fleet, trucks | `MACHINE_OUT_OF_SERVICE` / grounded verdict; `CAPACITY_SHORTFALL` notice | `DEFAULT_CAPACITY_RESOURCES` is a floor only when state has no fleet; a downed unit drops a real slot | **Complete** — `capacityResourcesForState` derives from state; dispatch uses `availableSlotsFor` |
| Resume and carryover `scheduler/carry-over.ts#autoResumeDecision`, `#cancelParityKindForOrder`; `observe.ts#buildObservation` | paused orders, resume conditions, night automation | `paused_operator`, 21-day auto-cancel, stale release | a repair that does not bind capacity leaves the order paused; cancel parity yields one terminal kind | **Partially functional** — repair auto-resumes operator-paused orders via `repairResumeWorkOrderIds`, but the repair must be paid/completed; no config bypass found |
| Replacement / value `machinery.ts#machineSaleQuoteCents`, `#auctionSettlement`, `#repairValueGainCents`, `#repairNetNavCents`; `lender.ts#lienSaleGuard` | resale, auction, collateral, replacement lead time | `saleQuoteCents`, auction listing, lien guard | repair vs replace decided on state-derived value, not caller label | **Complete (except caller upkeep debt authority F2)** — valuation consumes condition/hours/age; `sell_machine` ignores caller price |
| Settlement `scoring.ts#computeNav`, `#forcedLiquidationNav`; `ledger.ts#assertLedgerBalanced`; `facade.ts#stateHash` | cash, repair expense, debt, NAV | `repairs` account balance, ledger once-keys, state hash | debt and lost capacity post once and survive replay | **Partially functional** — repair cash once-keyed; upkeep time-weighted accrual can post repeatedly (F1) |

## Coverage caveats

- No runtime probe was authorized or executed. Exit-by-exit behaviour (exact hashes, closure timing, 365/730-day runs) is derived from code, not observed.
- `runScheduledMaintenance` auto-executes an overdue (100 h / 500 km) service at Night when cash covers it, so "skip service" only persists when cash is short or the machine is already `outOfService`. The prompt's "deferred service" chain is therefore cash-constrained rather than purely discretionary.
- `manage_shop action=open` requires the part to be on hand; a missing-parts shop job cannot be opened at all (parts delay lives in the dealer `repair_machine` path and in `manage_shop action=order` lead time). The prompt's mandatory parts-delay case is reprised through those two paths.
- The upkeep accrual is not gated by a `realism_v1` ruleset check in current source; it runs whenever `state.upkeep.items` is non-empty, whichever ruleset produced it.
- `assetDebtHaircutPct` is advisory-only in `v6ObservationViews` and is not posted to NAV or resale (see findings).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
