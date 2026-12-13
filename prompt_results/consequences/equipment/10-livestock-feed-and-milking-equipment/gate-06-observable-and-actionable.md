# Gate 6 - Observable and actionable

`get_machinery_status`, `get_upkeep`, `bulkTankObservation`, `herdHealthAlerts`,
`herdWorkAlerts` or equivalents disclose cause, severity, ids, deadline and
enabling tool in time.

## Verified (source-verified)

- Dry fuel / reserve / overdue service / grounding codes with enabling tools
  (`refuel`, `schedule_maintenance`, `repair_machine`).
- `WARM_TANK`/`COOLER_FAILURE` notices naming the herd and dump state
  (`livestock-tick.ts:613-631`), plus `bulkTankObservation` in observation
  (`observe-views.ts`).
- Parlor calibration notice with `calibrate_equipment kind=milking_parlor`
  (`registry-livestock.ts:1964-1974`).
- TMR calibration notice (`NOTICE-CALIBRATION` in `inputs.ts`) and fuel-reserve
  notice.
- Mastitis/withdrawal alerts and `herdHealthAlerts`, `herdWorkAlerts`.
- Tank serviceability refusal names `repair_machine`.

## Gaps

- No alert for a mixer operating without a bound tractor/operator because that
  binding is not required (F2).
- Liner-hours wear is shown in machinery status but raises no alert of its own;
  only the 180-day calibration clock does (F3).

## Verdict

Actionable for every implemented loss path.
