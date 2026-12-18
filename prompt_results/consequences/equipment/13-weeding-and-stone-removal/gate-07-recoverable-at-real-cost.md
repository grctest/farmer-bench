# Gate 7 - Recoverable at real cost

Whether re-pass, treatment, calibration, repair and replacement are reachable,
bounded and charged once without erasing history.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `start_work_order`/`activate_work_order` (re-pass), `spray_field` (chemical treatment), `repair_machine`, `schedule_maintenance`, `manage_shop`, `calibrate_equipment`, `clean_implement`, `manage_sprayer clean`, `lay_up_machine`/`unlay_machine`, `buy_machine`, `hire_contractor`. |
| Registration/availability predicate | Machinery/field_work domains; `calibrate_equipment` requires a catalog-applicable kind; `clean_implement` requires catalog kind tillage/planter; contractor services are a closed list. |
| Handler | `machinery-logistics.ts#calibrateToolEntry`, `#cleanImplementToolEntry`, `#layUpToolEntry`; `machinery-repair.ts#repairToolEntries`; `field-work.ts` spray; `scheduler.ts`. |
| Engine mutation | Calibration stamp + worker hours; cleanout stamp + 2,500c; lay-up stamp + 8,500c; repair condition gain + once-keyed ledger; weed charge + seedbank writes. |
| Scheduler/Night caller | Night weed charge; Night maintenance; repair completion resumes the persisted resume list (`machinery-system.ts#createMachinerySystem`). |
| Persisted state | `calibrationDays`, `lastCleanoutDay/YearIndex`, `foulingPct`, `laidUp`/`layUpYearIndex`/`layUpThroughYearIndex`, `condition`, `repairResumeWorkOrderIds`, ledger once keys. |
| Observation/alert | Notices (`MACHINE_LAID_UP`, `WEED_RESISTANCE_STAMPED`, `WEED_PASS_INJURY`, `STONE_PICK_POOR_CONDITION`), machinery status, repair quote data. |
| Recovery action | As listed; treatment cost through `pestTreatmentChargeCents`, repair through `machineRepairQuote`. |
| Buyer/disposal gate | Post-clean pass allowed; repair raises resale on the same basis. |
| Ledger/NAV settlement | Repair: one ledger once key (`repairLedgerOnceKey`); cleanout/lay-up: balanced repairs/cash postings; weed charge: one posting per completed order tagged `weed-pass-order:<id>`. |
| Exact source symbol | `src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry`; `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges`; `src/farmbench/engine/machinery.ts#machineRepairQuote`. |
| Evidence class | source-verified |

**Verdict: PARTIAL.**

Reachable and bounded:

- Re-pass: yes, subject to seedbank/stone gates; bounded by stage/ceiling.
- Chemical treatment: yes, `pestTreatmentChargeCents(profile, acres)` when a
  weed profile resolves, charged through the Night agronomy settlement.
- Repair: yes, condition-gain bounded to 100, once-keyed, with persisted
  downtime and resume list; repair cannot mint NAV because the quote is on the
  current resale basis.
- Lay-up/unlay: yes, 8,500c each, shed-capacity gated, idempotent per year.

Unreachable or partial:

- Calibration for `weeder`/`stone_picker`: `calibrationKindsForMachine` returns
  `[]`, so `calibrate_equipment` refuses `CALIBRATION_NOT_APPLICABLE`. No stamp
  can ever exist, so `calibrationOverdue` and `applyCalibrationConsequences`
  cannot price these implements.
- `clean_implement` for `weeder`/`stone_picker`: `CLEANING_NOT_APPLICABLE`.
  A weeder registered as a hygiene machine can be cleaned through
  `manage_sprayer clean`, which clears the resistance-carrier clock, but that is
  a sprayer seam, not implement fouling.
- Custom hire for weed or stone removal: no service id exists in
  `CONTRACTOR_SERVICE_IDS`, so it is not an alternative to an emergency
  re-pass.
- Machine spill contain/clean: no public action produces or clears a spill
  (F-13-07).

History is preserved: cleanout and calibration stamp dates, resistance stamps,
ledger once keys and notices are not erased by a later pass.
