# 09_missing — Gap audit: machinery & equipment operation

Companion to `09_machinery_equipment.md`. Same method and verdict scale as
`01_missing_soil_tillage_field_prep.md`.

All other gaps from this audit are integrated (`configure_machine` with power/
capability gates, catalogue lead times with Night-tick delivery, repair as
scheduled downtime with dealer queue + parts/crew split, `calibrate_equipment`
debits that bite into seeding/applied-rate/overlap/fuel, yard-tank fuel
logistics with run-dry idle, winter-diesel cold-start checks, header/power
hard gates with `IMPLEMENT_INCOMPATIBLE`, combine settings with loss/crack
dockage, auction settlement netting commission + transport — see CHANGELOG
Unreleased). Only the items below remain open.

## Partially supported

- **Lease-vs-buy-vs-hire.** All three exist — `lease_machine`,
  scarcity-curved `hire_contractor` (`engine/contractor-capacity.ts`) — but
  catalog lease terms differ from the doc's 2.25%/mo + fee, and no comparison
  tool exists. The own-vs-hire judgment is executable but unaided.
- **Service intervals.** 100 engine-hours tracked
  (`MACHINE_SERVICE_INTERVAL_HOURS`, `engine/machinery.ts`,
  `hoursUntilService` in `get_machinery_status`); no 500 km element.
- **Safety split.** Uncertified spray is hard-blocked (`NOT_CERTIFIED`,
  owner exempt); RUP label cuts are warnings + inspection-lottery only. No
  PTO/guard/PPE/lock-up/key tools; the `nightLights` flag
  (`scheduler/capacity.ts`) has no setter. Rest days are voluntary
  (`timeOffDays`, `engine/labor-system.ts`; owner `restDayRecommended`,
  `engine/wellbeing-system.ts`), never mandated; solo bin entry is
  assignable.
- **Upkeep ledger.** Engine has categories/defer/debt
  (`engine/upkeep.ts`) and the overhead reserve is deducted from schedulable
  crew, but no defer tool exists in the dispatcher and `get_upkeep` returns
  only `{reserveCents}` (`tools/registry/finance.ts`). The overhead-deny
  failure cannot be committed *or* avoided through play — it does not exist.

## Missing

- **Wash/clean, fire kit, lay-up, key control.** No fuel-grade/cold-start
  mechanic beyond winter diesel, no clean/extinguisher/lay-up/key tools; no
  chaff/fire/battery events (generic safety notices only).
