# Stage 6 — Recovery

Question: does power restore and automation resume after the outage, with fuel accounted?

## What works

- **source-verified** `advancePowerNight` sets `gridUp: true` and clears `cause` when
  `outageDaysRemaining` hits zero; the next Night's automation pass then passes
  `powerAvailable` and rules execute again.
- **source-verified** fuel is debited per carrying night and the remainder is persisted on
  `power.generatorFuelL`; `refuel_generator` republishes the power-availability bucket.
- **source-verified** an outage that outlives the fuel reserve does not stop the clock: the
  grid still restores on schedule, and `OUTAGE_FUEL_EXHAUSTED` points at the refuel tool.

## Gaps

- There is no "outage ended" notice; recovery is only visible by the absence of the
  `IRRIGATION_POWER_UNAVAILABLE` notice and by `gridUp` flipping in status.
- Fuel spent during an outage is not attributed anywhere (no per-cause cost record), so an
  agent cannot reconcile storm cost.
- A carried outage does not damage cold chain, milk tanks or stored grain by itself; those
  read power only where each system checks it.

## Fix

- Emit one `GRID_RESTORED` notice on the transition with the litres burned and cash spent
  for that outage, and record it under the outage cause.
