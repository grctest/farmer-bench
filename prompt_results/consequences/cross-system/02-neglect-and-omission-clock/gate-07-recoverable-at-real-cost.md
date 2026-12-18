# Gate 7 - Recoverable at real cost

**Verdict: PASS (with two narrow exceptions).** Every damaged clock that has a live consequence also has a reachable paid or time-costly recovery that is priced once and bounded, and the recovery does not erase the historical damage. The exceptions are the notice-to-comply fine (nothing to recover because no notice is ever written, `F-02-05`) and the dead-stock pairing after the 20-record care cap (`F-02-07`).

Run identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, pragmatist, 365 days. No runtime probe.

## Recovery paths

| Damage | Recovery action | Cash / parts / labour cost | Bounded gain | History retained | Exact symbol | Evidence |
|---|---|---|---|---|---|---|
| Care neglect | `husbandry_task` feed/water/bedding/vet | `CARE_TASK_SPECS` cost + wages; feed is inventory-backed | health delta +0.5 to +5 per task; same-day repeat grants 0 extra | care record remains; health already lost is not restored beyond the delta | `care.ts#CARE_TASK_SPECS`, `#recordCareTask` | source-verified |
| Hunger / thirst | `manage_livestock` feed/water, buy inputs | catalog feed price + duty | reserve up to current need (1.5x drought for water) | mortality debt and condition loss remain | `care.ts#creditCareReserves` | source-verified |
| Mastitis / SCC | `manage_dairy action=treat_mastitis` | treatment cost; withdrawal blocks milk | cases clear once per phase; SCC uplift cleared; withdrawal persists | treatment record and withdrawal stay | `dairy-operations.ts` treatment path | source-verified |
| Warm tank | `manage_dairy` service cooler, repair thermostat calibration | service fee + worker hours | cooler capacity restored; temperature recovers 1.5 C/tick toward 3 C | dumped-milk loss already posted | `dairy-operations.ts#coolerForHerdWithTank`, `#nextTankTempC` | source-verified |
| Missed sessions | collect sessions, treat mastitis | milking wages + treatment | yield factor recovers; mastitis/SCC debt only through treatment | missed records and SCC history | `dairy-operations.ts#missedMilkingFactor` | source-verified; free counter reset `F-02-06` |
| Machine wear / breakdown | `repair_machine` (dealer or yard), `schedule_maintenance` | dealer cash + downtime; yard parts + 4 crew hours + skill; service flat fee | condition +20 default bounded to 100; service clears overdue | engine hours and odometer are not rewound by repair; service resets the interval stamp only | `machinery.ts#machineHoursUntilService`, `shop.ts#completeRepairJob` | source-verified |
| Calibration lapse | `calibrate_equipment kind=...` | worker hours by kind (0.5-2), accrue pay | clears that kind's debit on later operations | stamp overwritten for that kind only | `calibration.ts#CALIBRATION_WORKER_HOURS` | source-verified |
| Paused / overdue order | `resume_work_order`, `activate_work_order`, replant | capacity + seed + time | progress resumes; a cancelled order cannot be un-cancelled | cancel reason and sunk seed remain | `scheduler/work-orders.ts#resumeWorkOrder`, `carry-over.ts#autoResumeDecision` | source-verified |
| Late planting | final-planting override on the order | caller override only restores insurance coverage, not the 0.7 fitness factor | coverage only | `fieldHistory` retains the late stand | `timing-curves.ts#finalPlantingCoverage` | source-verified |
| Spill | `contain_spill` | published duty cost | stops future liability accrual | posted liability remains in `funds` | `waste-system.ts#advanceWasteNightTick` | source-verified |
| Dead stock | `husbandry_task task=dispose` render/compost | 2,500c spec or published method cost | retires dead rows; sale gate clears | death movement remains in history | `livestock-husbandry.ts` disposal path | source-verified |
| Owner fatigue | implicit rest day (<0.5 h) or hire crew | opportunity cost; wages | fatigue -18, sleep debt -25, consecutive days 0 | stress and incident history not cleared | `wellbeing-system.ts#advanceOwnerWellbeing` | source-verified |
| Notice-to-comply | `file_report` (mapped) | none reachable | none | none | `waste-system.ts#noticeFineCents` | source-verified; **no notice writer** (`F-02-05`) |

## Notes
- Recovery is never free in the traced paths except the owner's rest day (opportunity cost, not cash) and the milking counter reset (finding `F-02-06`).
- No path was found where a paid recovery mints NAV above the cost of the damage; `machineMaintenanceCostCents` is floored at the NAV uplift so servicing cannot mint NAV.
- Retry behaviour: repair in progress returns `REPAIR_ALREADY_PENDING`; a care task already recorded in the tick is refused before any cost is posted; a completed work order is terminal.
