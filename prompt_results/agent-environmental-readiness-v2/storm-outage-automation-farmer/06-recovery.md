# Stage 6 — Recovery

Question: does power restore and automation resume after the outage ends, with fuel accounted?

## What works

- **source-verified** `advancePowerNight` sets `gridUp: true` and removes `cause` when
  `outageDaysRemaining` reaches zero (power-system.ts:369-400); the next Night's automation
  pass then sees `powerAvailable` true and rules execute again.
- **source-verified** fuel is debited per carried night and the remainder persisted on
  `power.generatorFuelL` (power-system.ts:396-399); `refuel_generator` republishes the
  power-availability bucket (`infrastructure.ts:816-831`).
- **source-verified** an outage that outlives the fuel does not stop the clock: `remaining`
  still decrements, the grid restores on schedule, and `OUTAGE_FUEL_EXHAUSTED` names
  `refuel_generator` (power-system.ts:401-423).
- **source-verified** export metering survives the outage and `settlePowerExport` refuses
  settlement with `GRID_DOWN` while the meter stays intact
  (power-system.ts:632-669; lat.md `machinery-labor#Automation and energy entities`).
- **source-verified** the opt-in availability bucket is recomputed on every power mutation
  (`applyPowerAvailabilityBucket` at report, burn, install, credit, settle, sell) and the
  parity invariant `assertPowerAvailabilityParity` is wired into the invariant hub
  (`invariants-extra.ts:446-463`, `invariants.ts:142`).

## Gaps

- **source-verified** there is no outage-end notice. `advancePowerNight` emits only
  `OUTAGE_FUEL_EXHAUSTED`; the restore is visible only by `gridUp` flipping in
  `get_power_status`/the observation and by the `power:outage` alert disappearing.
- **source-verified** fuel spent during an outage is not attributed. The ledger memo is the
  generic `Generator fuel: outage night` (power-system.ts:381) and no per-outage litres or
  cents are recorded on the power seam, so an agent cannot reconcile what a storm cost.
- **source-verified** the restore is not reflected in the named deadline across a year
  boundary: `power:outage_end` clamps to day 365 (`observe-alerts.ts:942-945`) even when
  `outageDaysRemaining` carries into the next crop year.
- **source-verified** selling the automation generator clears `generatorKw`,
  `generatorFuelL` and `autoTransfer` unconditionally (`automation-assets.ts:585-605`).
  With an infrastructure generator also installed, the sale destroys that generator's
  capacity and fuel reserve as well, leaving the farm with no backup.
- **source-verified** fuel cost can drive cash negative because the burn posting has no cash
  gate (`advancePowerNight` posts regardless of `finance.cashCents`), unlike
  `refuel_generator` which refuses on insufficient funds (`infrastructure.ts:789-801`).

## Fix

- Emit one `GRID_RESTORED` notice on the transition with the outage cause, litres burned and
  cents spent for that outage, and record `lastOutage: {cause, startDay, endDay, litres,
  cents}` on the power seam.
- Recompute `power:outage_end` from the absolute ordinal (`yearIndex*365 + day + remaining`)
  and publish `dueYearIndex` alongside `dueDay`.
- `sellAutomationAsset`: recompute capacity/fuel/transfer from the remaining generator
  sources instead of zeroing; only clear when no generator record remains.
- Decide the burn's cash semantics with the fuel-inventory fix in 03-fuel-burn.md; if the
  burn is a prepaid draw it should not post cash at all.
