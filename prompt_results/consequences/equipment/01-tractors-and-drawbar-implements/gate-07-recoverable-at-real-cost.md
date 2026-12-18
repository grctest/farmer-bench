# Gate 7 - Recoverable at real cost

Run identity: seed `1`, `standard`, `full`, `herd`, `baseline`, `standard`,
`pragmatist`, 365 days. No probe authorized.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `repair_machine` (`machineId`, `conditionGain` 1-100 default 20, `vendor` dealer/yard, `workerId`, `express`), `schedule_maintenance`, `manage_shop` (`order_parts`, `open_repair_job`, `complete_repair_job`), `calibrate_equipment`, `clean_implement`, `refuel`, `lay_up_machine`/`unlay_machine`/`draw_machine_from_layup`. |
| Registration/availability predicate | Registered `M/A/E`; yard repair needs a stocked spare-parts lot and a skilled hand; shop jobs need bay hours and on-hand parts. |
| Handler | `machinery-repair.ts#repairToolEntries`; `machinery.ts#schedule_maintenance`; `tools/registry/shop.ts`; `machinery-logistics.ts`. |
| Engine mutation | `repairMachine` + `withRecomputedResale`; `readyTick`/`outOfService`; `lastServiceEngineHours`/`odometerKm` reset on service; `calibrationDays`; `lastCleanoutDay`. |
| Scheduler/Night caller | `machinery-system.ts#completeReadyRepairs` resumes persisted order ids; `runScheduledMaintenance` services overdue machines at Night. |
| Persisted state | Condition, readyTick, repair fields, resume list, service clocks, calibration stamps, ledger postings. |
| Observation/alert | `REPAIR_COMPLETED` (enabling `activate_work_order`), `MAINTENANCE_COMPLETED`, `MAINTENANCE_DEFERRED`, calibration notices. |
| Recovery action | The tools above; `resume_work_order` for manual resume. |
| Buyer/disposal gate | Post-repair value is re-priced through the same basis; sale sees it. |
| Ledger/NAV settlement | `repair_machine` posts one once-keyed balanced entry (`repairs` debit = parts + labour; `cash` credit = labour; `inventory` credit = parts). Shop charges at job open, completion applies the gain at zero cost. Service posts `repairs`/`cash`. |
| Exact source symbol | `machinery.ts#machineRepairQuote`; `machinery-repair.ts#repair_machine` (lines 53-498); `ledger.ts#repairLedgerOnceKey`; `machinery-system.ts#completeReadyRepairs`. |
| Evidence class | source-verified |

## Required proof

- Bounded gain: `conditionGainApplied = min(100, condition + gain) - condition`.
- Priced once: `settlementKey = repairLedgerOnceKey(machineId, job:condition:gain)`;
  `hasLedgerOnceKey` returns `ALREADY_SETTLED` before any state write;
  `postOnceKeyedLedgerEntry` re-checks at post time.
- No double heal: a pending repair (`outOfService && readyTick > ticks`) refuses
  a second claim with `REPAIR_ALREADY_PENDING`; shop completion refuses a
  completed job with `ALREADY_CONTAINED`.
- History preserved: `repairMachine` changes condition and resale only; engine
  hours/odometer/age/calibration are untouched, so a repaired machine still
  carries its hours-based depreciation and service clock.
- Service resets only the service clocks and condition heal; it is priced at
  `machineMaintenanceCostCents` (max of the full-basis quote and the NAV gain),
  so servicing cannot mint NAV.
- Downtime is real (`repairDowntimeDays`, parts delay 0/5/2, express -1 day,
  yard -1 day, floor 1) and the machine stays out of service until `readyTick`.

## Gaps

- `clean_implement` charges 2,500c and 1 worker hour, but the condition it
  claims to restore is consumed by no settlement path (F-01-09) - the paid
  action recovers nothing modelled.
- `unlay_machine` charges 8,500c to clear exactly the stamps
  `draw_machine_from_layup` clears for free (F-01-13).
- `maintenanceScheduled` is not cleared by `repair_machine`. If an agent
  schedules service and then also buys a repair, `runScheduledMaintenance`
  still services and charges the machine while it is `outOfService`, carrying
  the pending `readyTick` forward - two paid writes for one window
  (`machinery-system.ts` lines 2686-2762). Bounded, but not mutually
  exclusive.

## Verdict: PASS with named gaps (source-verified)

Every paid recovery is reachable, bounded and charged once. Two recovery
actions are economically hollow or dominated, which is recorded rather than
counted as clean recovery.
