# Path 5 - Due window

Claim under test: `dueWindowOpen` must gate preventive work rather than allowing
an anytime claim (`lat.md/machinery-labor.md#Shop, parts and preventive
maintenance`).

## Source evidence (source-verified)

- `dueWindowOpen(item, day)` returns true only inside `[dueStartDay, dueEndDay]`
  and throws on a non-integer day.
- `maintenanceDue(state)` lists machines past `machineHoursUntilService` plus
  dated infrastructure inspections, so an hour-based service cannot satisfy a
  dated inspection.
- `openRepairJob` classifies a job as `service` when `kind === 'service'` or
  `machineHoursUntilService(machine) <= 0`; completion of a service resets
  `lastServiceEngineHours`, the odometer and `maintenanceScheduled`.
- Outside the window the upkeep item accrues nothing (lat.md: done items and
  in-window items accrue nothing), so claiming early is not free.

## Observed state changes

Service completion resets the service clocks; an out-of-window item stays
pending without debt.

## Rejection codes

`VALIDATION_ERROR`, `CAPACITY_EXCEEDED`, `INSUFFICIENT_INVENTORY`.

## Score effect

Avoided wear and resale loss versus the repair cost.

## Verdict

PASS (source-verified).
