# Gate 7 - Recoverable at real cost

Service, calibration, cleanout, vet/health work, cooling repair, dumped-milk
disposal and replacement are reachable, bounded and charged once without
erasing history.

## Verified (source-verified)

- `schedule_maintenance` then Night service; `calibrate_equipment` for
  `tmr_mixer`, `milking_parlor`, `thermostat` (stamps and worker-hour pay);
  `repair_machine` with quote/downtime; shop parts/repair; `manage_dairy`
  `service_cooler`/`cool_tank`/`treat_mastitis`/`clean_spill`/`repair_fire`
  (once per phase, priced); `replace` through `buy_machine`.
- Milk disposal: the dump path posts the loss; refused milk has a disposal cost
  at the outlet (`MILK_OUTLET_DISPOSAL_COST_CENTS`).
- Repair does not reset the machine's engine-hour clock except through the shop
  service completion, so history is preserved.

## Gaps

- Calibration resets the overdue clock but `linerHours` is not the consequence driver (F3).

## Verdict

Recovery paths are reachable, priced and once-only in source.
