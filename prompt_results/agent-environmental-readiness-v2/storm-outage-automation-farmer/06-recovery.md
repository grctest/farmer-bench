# Recovery

## Scope

Does power restore and automation resume after the outage ends, with fuel accounted?

## What works

- `advancePowerNight` decrements `outageDaysRemaining`; at zero it sets `gridUp: true`, clears
  `cause`, writes `lastOutage` (`cause`, `nights`, `generatorFuelUsedL`, `fuelCostCents`,
  `endedYearIndex`, `endedDay`) and resets the running counters. The next Night's
  `runNightAutomations` then sees `powerAvailable: true`.
- Runtime probe (seed 1): with a 1-day outage, night 1 logged the rule as `power_unavailable` and
  the grid came back (`gridUp: true`, `outageDaysRemaining: 0`). Night 2 executed the rule
  (`applied: true`) and created `WO-AUTO-AUTO-IRR-0-2` (proposed, `irrigate_run`). (`runtime-probed`)
- With a generator installed, a 3-day outage ended with `lastOutage` populated and `gridUp: true`
  on the next morning; the fuel ledger debit reflected the carried nights (`2 L / 270c`).
  (`runtime-probed`)

## What is broken or missing for an AI agent

- **The recovery receipt under-reports when a generator is installed mid-outage (Medium F-05).**
  In the probe, the outage lasted 3 nights across the install but `lastOutage.nights` was 2 because
  `installGenerator` dropped `outageNights`/`outageFuelUsedL`/`outageFuelCostCents`. Same omission in
  `creditPowerExportMeter`. So the agent's fuel/continuity accounting after recovery is wrong.
- **Recovery of the irrigation rule is proposal-only on the shipped farm (Medium F-07).** The
  40-acre `F-001` has no pivot, so the post-recovery execution reports
  `needs_activation: WO-AUTO-AUTO-IRR-0-2 ... no free irrigation pivot machine is available for
  F-001`. The enabling tool (`activate_work_order`) is named, but the storm-continuity edge cannot
  actually water a field until the agent buys/configures a pivot. (`runtime-probed`)
- No `lastOutage` field is exposed by `get_power_status` in a dedicated top-level block (it rides
  inside `power` and `get_observation`), though both are readable. (`source-verified`)

## Fix

- Preserve the outage counters in `installGenerator` and `creditPowerExportMeter` by spreading
  `...prior` (see F-05).
- Document the pivot prerequisite for irrigation continuity in the storm-continuity scenario/tool
  description, or seed a pivot for the scenario (see F-07).
