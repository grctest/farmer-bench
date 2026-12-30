# Gate 7 — Recoverable at real cost

**Verdict: Partially functional (source-verified).** All paid recovery actions are
reachable and charged via the ledger/worker-hours; the grain-path cleanout recovery
seam is not live (F-02).

## Required proof

| Field | Evidence (source-verified) |
|---|---|
| Public tool/action and schema | `configure_machine` (switch time: 1 h per header change, `HEADER_SWITCH_HOURS`), `calibrate_equipment` (worker hours per `CALIBRATION_WORKER_HOURS`), `clean_implement` (2,500c + 1 worker hour, tillage/planter only), `unload_grain` (free, bin capacity bounded), `repair_machine` (dealer cash/downtime, yard half cash + 4 crew hours), `schedule_maintenance` (routine service), `manage_shop` (`order_parts`, `open_repair_job`, `complete_repair_job`), `stone_pick`, `dry_batch`/`aerate`, `lay_up_machine` (8,500c), `unlay_machine`, `sell_machine`. |
| Handler | `configureMachineToolEntry`, `calibrateToolEntry`, `cleanImplementToolEntry`, `unloadGrainToolEntry`, `layUpToolEntry`, `unLayUpToolEntry`, `repairToolEntries`, `shopToolEntries`. |
| Engine mutation | `repairMachine` returns condition gain and cost; `machineRepairQuote` prices parts+labour+days; `applyCalibrationConsequences` applies the overdue debits until calibration is stamped; `applyCombineLoss`/`combineLossFromSettings` stop applying once `combineLossApplied` is set; `applyHarvestDowntime` sets a 2-day `readyTick`. |
| Scheduler / Night caller | `createSchedulerSystem` schedules repair/stone-pick orders; `createMachinerySystem`'s `completeReadyRepairs` returns the machine at `readyTick` and resumes paused orders; `createFinanceSystem` posts routine-service cost. |
| Persisted state | Repair postings, `outOfService`/`readyTick`, `calibrationDays`, `combineSettings`, `field.stoneLoad`, `grainTankBu`, lot moisture/condition after drying. |
| Observation / alert | Notices name the recovery action (`REPAIR_ALREADY_PENDING`, `MACHINE_AT_FULL_CONDITION`, `CALIBRATION_STATUS`, `GRAIN_TANK_FULL`, `BIN_FULL`, `MACHINE_FIRE`, `MACHINE_SPILL`, `MACHINE_GROUNDED`). `REPAIR_ALREADY_PENDING` prevents a second claim while down. |
| Recovery action | See tool list; every recovery is a registered tool with an explicit cost, and fire/spill cleanup is once-keyed. |
| Buyer / disposal gate | `sell_machine` requires no active use/lien/contamination; the sale proceeds use `machineSaleQuoteCents` + `auctionSettlement`; `lienSaleStatusForLot` gates pledged lots. |
| Ledger / NAV settlement | Repair debits `repairs`/`cash` (yard splits parts/labour), calibration accrues worker pay (owner hours recorded via `workedHoursToday`), lay-up debits `repairs`/`cash`; fire cleanup debits `losses`/`cash` via once-key; spill containment/cleanup debits `losses`/`cash` via once-keys. |
| Exact source symbol(s) | `src/farmbench/engine/machinery.ts#repairMachine`, `#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#machineRepairQuote`, `#machineSpillCleanupQuoteCents`; `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`; `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#cleanImplementToolEntry`, `#unloadGrainToolEntry`, `#layUpToolEntry`. |
| Evidence class | `source-verified`. |

## Gaps

- **F-02 (Medium-High):** no live `clean_grain_path` action and no wiring of
  `recordGrainPathCleanout`; the advertised prior-crop residue/specialty cleanout cannot be
  performed or enforced.
- **F-01 (High):** no tool can engage/fit a rock trap; the only recovery from a stony field is
  `stone_pick` (state-reducing pass) or accepting the 25,000c + 2-day rock outcome.
- Everything else is bounded and charged once: repair, fire cleanup (once-key), spill
  containment/cleanup (once-keys), implement cleanout (stamped `lastCleanoutDay`),
  calibration (worker hours).
