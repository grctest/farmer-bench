# Gate 7 - Recoverable at real cost

**Verdict: Partially functional.** Setup correction, repair, parts, custom
harvest, drying and disposal/replacement are reachable, bounded and charged
once. Two mandated recoveries are not reachable: unloading the opening
combine's tank (no tank seam) and cleaning a machine spill (no spill trigger or
contain action); combine/header grain-path cleaning has no tool either.

## Gate record

| Field | Entry |
|---|---|
| Public tool/action and schema | `configure_machine`, `clean_implement`, `unload_grain`, `repair_machine`, `manage_shop` (`order_parts`, `open_repair_job`, `complete_repair_job`), `schedule_maintenance`, `lay_up_machine`/`unlay_machine`, `dry_batch`, `manage_storage`, `hire_contractor`, `buy_machine`, `sell_machine`, `list_machine_auction`, `refuel`, `respond_to_incident`. |
| Registration/availability predicate | Phase `M/A/E`; headers need an owned fleet record to be bound by `configure_machine`; `clean_implement` only for tillage/planter catalog kinds; `unload_grain` needs `grainTankCapacityBu`; class 9 purchase needs T2 qualification and 35-day lead. |
| Handler | Gate 1 handlers plus `structures.ts#structuresToolEntries` for disposal of structures. |
| Engine mutation | `checkMachineConfigure` switch hours; repair condition heal + `outOfService`/`readyTick`; shop jobs; dryer batch; custom hire field effect; machine sale removal. |
| Scheduler/Night caller | `completeReadyRepairs` resumes exactly the persisted `repairResumeWorkOrderIds`; `runScheduledMaintenance`; `applyMachineLayUp`; dryer Night controller; `coop-system.ts#settleDueContractorBookings`. |
| Persisted state | `repairResumeWorkOrderIds`, `lastRepairKey`, shop jobs, drying batch queue, booking records, postings. |
| Observation/alert | Quotes (`preWorkQuote`, repair quote, replacement cover), `REPAIR_COMPLETED`, shop alerts, `MACHINE_DELIVERED`. |
| Recovery action | See comparison below. |
| Buyer/disposal result | Repaired machine's resale/NAV rises on the same basis; refused lot disposal path; auction settlement nets 3% + 15,000c. |
| Ledger/NAV settlement | `repairLedgerOnceKey` / `postOnceKeyedLedgerEntry`; repair net NAV is `repairNetNavCents`; drying fees once-keyed (`dryerBatchOnceKey`). |
| Exact source symbol | `machinery.ts#machineRepairQuote`, `#repairNetNavCents`; `machinery-repair.ts#repairToolEntries`; `shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`; `drying.ts#recordFinishedDryingBatch`; `coop-system.ts#settleDueContractorBookings`. |
| Evidence class | source-verified; shop/custom-hire rates also committed-artifact in `lat.md/machinery-labor.md`. No runtime probe. |

## Recovery comparison

| Route | Reachable? | Cost | Once-only? |
|---|---|---|---|
| Reconfigure header/settings | Yes | Switch hours (0.5 attach / 1.0 header) charged to a live order; factory options priced | Header stamp is a single write |
| Clean grain path (combine/header) | **No tool** | n/a | `recordGrainPathCleanout` is bounded but uncalled (F-04-16) |
| Clean tillage/planter implement | Yes | 2,500c + 1 worker hour | Day-stamped record |
| Unload tank | **Unreachable on opening combine and zoned path** | n/a | Lot-split id keeps lineage |
| Repair (dealer/yard) | Yes | Current-resale quote, express x1.5, parts lead, downtime | `repairLedgerOnceKey` |
| Shop parts/bay | Yes | Catalog part cost + bay hours | Job record + repair key |
| Routine service | Yes | Condition-gain quote, auto at Night when overdue | `lastServiceEngineHours` reset |
| Calibrate | Yes | Worker hours; frozen/lay-up gates | `calibrationDays[kind]` stamp |
| Custom combine | Yes | Per-service crew-day pool, rate rises to 2.5x ceiling | Booking record |
| Dry | Yes | Fuel + commercial fee; capacity-capped | `dryerBatchOnceKey` |
| Dispose refused lot | Yes | Shared zero-value disposal fallback | Outlet gate |
| Replace machine | Yes | Purchase price; T2 gate + 35-day lead for class 9 | Purchase marker |
| Fire cleanup | Automatic at Night | 4,500c | `machineFireCleanupOnceKey` |
| Spill contain/clean | **No action** | n/a | `settleMachineSpills` has no producer (F-04-15) |
