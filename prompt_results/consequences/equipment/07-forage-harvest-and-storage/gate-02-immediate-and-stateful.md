# Gate 2 - Immediate and stateful

**Gate question:** does the first effect change persisted implement/order/field/forage-lot/storage/feed/safety/liability state (not just a notice)?

**Verdict: Supported.**

Run identity: seed 1, ruleset `realism_v1`, standard opening, observability full, perturbation baseline, difficulty standard, stance pragmatist, 365 days. Runtime not re-probed.

## Consequence record

| Case | Public tool/action + schema | Availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state | Observation/alert | Recovery | Buyer/disposal gate | Ledger/NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Mow starts a cut | `manage_forage schedule operation=mow_forage` | Advertised M/A/E; activation binds tractor+cutter | `forageToolEntries` -> `createOperationWorkOrder` | `beginForageCut`: windrow `{fieldId, cropId, cutYearIndex, cutDay, cutAcres, cutYieldKgHa, moisturePct, qualityPct, rainHits, status:'curing'}`; field `lastForageCutYearIndex/Day`, `forageKgHa` reduced | Scheduler completion -> `applyForageWorkOrderCompletion` | `extendedSystems.forage.fields[]`, field stamps | Status windrow projection; pending cut blocks normal harvest | Rake/bale | None | None | `forage.ts#beginForageCut` | source-verified |
| Rain during cure | Night pass | Windrow not baled and not cut today | `advanceForageNight` -> `advanceCuring` | Moisture up 9 points, `rainHits+1`, quality -6, status recomputed | Labor Night pass | Windrow moisture/quality/rainHits | `forage:rain:<field>` in status alerts | Bale/salvage | Rain price factor at bale | Lot value | `forage.ts#cureWindrowDay`, `#advanceForageNight` | source-verified |
| Bale mints | `manage_forage schedule operation=bale_forage` | Live windrow; storage has room; record caps | `baleForage` | Provenance lot + hay inventory row, `lotSequence+1`, windrow `status:'baled'`, storage cost posted | Scheduler completion | `forage.lots[]`, `inventory[]` | `manage_forage status` lots; `FORAGE_BALE_BLOCKED` on failure | Test/move/sell | `STORAGE_FULL` refusal | Storage expense cash/inventory; lot at value | `forage.ts#baleForage` | source-verified |
| Bale blocked | Same | Full storage kind | `baleForage` -> `applyForageWorkOrderCompletion` | No lot; structured notice; order requeued with `pausedReason:'forage_bale_blocked'` and costs reversed | Scheduler `requeueBlockedWorkOrder`, `reverseWorkOrderCosts` | Notice `FORAGE_BALE_BLOCKED`, order queued, windrow kept | Notice with `blockedCode`, `resumable`, enabling tool | Free storage, rebind | Sell hint | Fuel/wear reversed | `forage.ts#forageBaleBlockedNotice`, `#isForageBaleBlockedResult`; `scheduler/index.ts:2103` | source-verified |
| Test ordered | `manage_forage {action:'test', lotId}` | Lot exists, not depleted, held quantity > 0, pending tests < 24, cash >= 4,500 | `testForageLot` | Test record with `resultDay = clock + 3`; cash debit | Labor Night pass resolves | `forage.tests[]`, ledger | Status `pendingTests` | Wait 3 days | None | 4,500c crop_protection/cash | `forage.ts#testForageLot` | source-verified |
| Roll pass | `start_work_order operation=roll` | Roller bound | `createOperationWorkOrder` | Field yield-potential x1.025 or x0.97, crust accumulator, residue x0.9, roll stamps | Scheduler completion | Field stand crust/yield fields | Roll notices | Repair | None | Fuel/wear | `crop-operations.ts:2166-2315` | source-verified |
| Mulch pass | `start_work_order operation=mulch` | Mulcher bound | Same | `residueKgHa` reduced by incorporation factor, optional compaction delta, `lastMulchYearIndex/Day` | Scheduler completion | Field residue/compaction | `MULCH_POOR_CONDITION` | Repair | None | Fuel/wear | `crop-operations.ts:2103-2165` | source-verified |
| Cover terminated | `terminate_crop` | Cover/failed stand; capability scope | `createTerminateWorkOrder` | Stand removed, soil N credit, residue, weed-seedbank factor, history row, service credit once | Scheduler completion | Field soil/residue/seedbank/history | Notice if mixed zones | Re-terminate | None | Cash/other income once | `crop-operations.ts#applyCoverTermination` | source-verified |
| Machine breaks | Active order | Bound unit in regime | Machinery tick | `outOfService:true`, `readyTick`, `partsStatus`, `workshopJobId`, condition wear, order pause | `createMachinerySystem` | Machine record + order status | `MACHINE_GROUNDED`/pause reason | `repair_machine`, resume persisted ids | None | Repair quote; resale | `machinery-system.ts:423-571, 1049-1121` | source-verified |
| Repair completes | `repair_machine` | Machine out of service | Repair tool + `completeReadyRepairs` | Condition restored, outOfService cleared, resume ids resumed once | Machinery tick | Machine condition, order status | `REPAIR_COMPLETED` with resumed ids | n/a | None | Parts/labour ledger | `machinery-system.ts#completeReadyRepairs` | source-verified |
| Lay-up | Night | Freezing season, shed free/intact, machine not busy | `applyMachineLayUp` | `laidUp`, `layUpStructureId/YearIndex/ThroughYearIndex`, 8,500c cost posted | Machinery Night pass | Machine lay-up fields, cash | Lay-up notice | `draw_machine_from_layup` | None | 8,500c repair/cash | `machinery-system.ts:2442-2565` | source-verified |
| Combustion | Night | `combustionRiskPct > 0` | `advanceForageNight` | Inventory burned, lot kg reduced, balanced loss posting | Labor Night pass | Lot quantity/quality, ledger | `FORAGE_COMBUSTION` | Sell/test | Sale gate | `losses`/`inventory` | `forage.ts:827-890` | source-verified |

## Per-asset decisions

- **Baler:** immediate effects are windrow `baled`, a minted lot + inventory row, storage expense, or a structured blocked notice with a requeued order. Stateful.
- **Forage cutter:** immediate windrow creation and field cut stamps; calibration loss mutates windrow quality. Stateful.
- **Roller:** immediate field stand/crust/residue mutation with notices. Stateful.
- **Mulcher:** immediate residue/compaction mutation with notices. Stateful.

## Notes

The only immediate-effect seam that failed in this gate is the baler-calibration lot write in the machinery hook, which is dead because it keys a non-canonical id (F-07-04); the bale-time haircut itself is stateful. Notices alone were not counted as consequences.
