# Stage 6 — Recovery

The question: does power restore and automation resume after the outage ends, with fuel accounted? **Mechanically yes, operationally thin.** Grid restoration is a real state transition and automation resumes the next Night, but there is no recovery event/notice, no reconciliation of fuel burned versus continuity delivered, and the final nominal night is restored early (so recovery effectively begins a day sooner than reported).

## What works

- `advancePowerNight` (`src/farmbench/engine/power-system.ts:80-100`) computes `remaining = max(0, outageDaysRemaining - 1)` (`:88`) and sets `gridUp: remaining === 0` (`:93`). When `gridUp` flips true, `powerAvailable` (`power-system.ts:43-48`) returns true on grid alone, so the very next automation pass executes rules again (`src/farmbench/engine/automation.ts:59-281`; scheduler night call at `scheduler/index.ts:986-996`). This is a real, deterministic state transition.
- Fuel burned is persisted: `generatorFuelL: max(0, power.generatorFuelL - (carrying ? 1 : 0))` (`power-system.ts:94`), and `get_power_status` (`operations.ts:715-729`) reports the post-outage `power` record including remaining fuel, so the agent can read the cost after the fact.
- Standing rules survive the outage unchanged: `runNightAutomations` reads `state.automation?.rules` (`automation.ts:71`) and only records executions; it does not disable rules on a power skip. On restoration the same enabled rules resume without re-setting. [[lat.md/scheduler#Work scheduling#Standing night automations]]
- A recovery-deadline hint exists while the outage is active: `observe.ts:1883-1898` publishes `power_outage_end` with the projected end day, enabling tool `get_power_status`.
- Asset wear persists across the outage: each executed Night degrades the generator asset (`useAutomationAsset`, `automation-assets.ts:281-304`) and service restores it (`serviceAutomationAsset`, `:338-372`), so continuity has a maintenance tail.

## What is broken or missing for an AI agent

- **F-03 — recovery starts one night early.** Because `advancePowerNight` runs before rule evaluation (`automation.ts:67-70`), the night on which `remaining` reaches 0 already executes automation (see [stage 4](stage-4-automation-skip.md)). A 3-day report yields two dark nights; the "recovery" night is billed 1 L of fuel despite grid return (`power-system.ts:89,93-94`).
- **No recovery notice/event.** A `GRID_OUTAGE_REPORTED` notice is emitted at onset (`events.ts:268-284`), but there is no matching `GRID_OUTAGE_RESTORED` notice and no event record closed out — so an agent auditing the season cannot see when continuity resumed except by polling `get_power_status` at the right tick.
- **No fuel-cost reconciliation.** Nothing reports "N outage-nights, N litres burned, M rules skipped, X work orders deferred." The incident path has a containment rate (`emergency-response.ts:327-335`) but the power seam has no analogous scorecard, so continuity is not auditable from a single read.
- **F-04 — no replenishment after recovery.** Fuel consumed during an outage cannot be restored through any tool; the only positive write is `installGenerator` via another $28k purchase (see [stage 3](stage-3-fuel-burn.md)). Over several outages the generator silently becomes unusable once `generatorFuelL` hits 0, with only the `generator_refuel` deadline pointing at the wrong tool (`observe.ts:1899-1907`).
- **F-02 — no incident closure on restoration.** Even if a `power_outage` incident was opened, `advanceIncidentsNight` only posts an unmitigated loss once after its deadline (`emergency-response.ts:255-305`); it never auto-contains on grid return.

## How to fix

1. Emit a `GRID_OUTAGE_RESTORED` notice and close the corresponding event when `advancePowerNight` flips `gridUp` true; include `fuelBurnedL`, `nightsSkipped` and `rulesSkipped` in that notice's data.
2. Add a `get_power_history`/reconciliation view (bounded outage records) to `get_power_status` data so the agent can audit continuity after the fact.
3. Fix the off-by-one in `advancePowerNight` (charge fuel and skip only while `remaining > 0`), and make the restoration notice carry the real restored day.
4. Wire generator refuel (F-04) so post-outage replenishment is possible and priced.

## Evidence

`power-system.ts:43-48,80-100`; `automation.ts:59-281`; `scheduler/index.ts:986-996`; `operations.ts:715-729`; `automation-assets.ts:281-304,338-372`; `observe.ts:1883-1909`; `events.ts:268-284`; `emergency-response.ts:255-305`. Runtime probe unavailable (environment EIO), see folder README.
