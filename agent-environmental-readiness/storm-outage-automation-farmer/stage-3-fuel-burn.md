# Stage 3 — Fuel burn

The question: does the generator burn fuel nightly and actually keep power on? **Yes, for the generator that exists — but fuel is a one-shot gift with no refuel path, and the burn rate is uncalibrated to any real load.** This stage is the one part of the storm-continuity loop that is mechanically live.

## What works

- `installGenerator` (`src/farmbench/engine/power-system.ts:103-122`) adds kW and fuel and sets `autoTransfer: true` (`:117`). It is called from `buyAutomationAsset` for `generator_auto_transfer` (`src/farmbench/engine/automation-assets.ts:262-273`), which posts $28,000 of capital to the `equipment`/`cash` ledger (`:233-261`) and installs 20 kW + 200 L from the profile (`automation-assets.ts:133-145`).
- `generatorUsable` (`power-system.ts:28-40`) is the real gate: it requires `autoTransfer`, `generatorKw > 0`, `generatorFuelL > 0`, and — when the asset seam exists — a serviced `generator_auto_transfer` asset with `conditionPct > 0` (`:34-39`). Asset wear (`useAutomationAsset`, `automation-assets.ts:281-304`) therefore genuinely degrades standby capability, and `serviceAutomationAsset` (`:338-372`) restores it.
- `powerAvailable` (`power-system.ts:43-48`) returns `generatorUsable(state)` during an outage, so an installed, serviced, fueled generator keeps automation powered for real. This is a state mutation consequence, not an advisory notice.
- `advancePowerNight` (`power-system.ts:80-100`) decrements `outageDaysRemaining`, sets `gridUp = remaining === 0` (`:93`), and debits exactly 1 L of fuel when it is carrying load (`:89,94`). It is driven once per Night from `runNightAutomations` (`automation.ts:67-70`), which the scheduler calls unconditionally at Night (`scheduler/index.ts:986-996`). [[lat.md/land-water#Farm utilities]] [[lat.md/scheduler#Work scheduling#Capital automation]]
- The generator's explicit Night effect (`src/farmbench/engine/automation-effects.ts:476-486`) emits `AUTOMATION_GENERATOR_READY`, but its substantive effect is the `powerAvailable` gate above.

## What is broken or missing for an AI agent

- **F-04 — no generator refuel tool exists.** `refuel_generator` appears only inside a notice string (`src/farmbench/engine/events.ts:282`); `observe.ts:1902` names enabling tool `refuel`, which is the *machine* fuel action, not generator fuel. The only production write to `generatorFuelL` that increases it is `installGenerator` (`power-system.ts:103-122`), reachable only by buying another generator asset. A long storm season with repeated outages has no priced, repeatable way to replenish the 200 L reserve.
- **Uncalibrated burn.** `advancePowerNight` burns a flat 1 L/night (`power-system.ts:94`) regardless of `generatorKw`, `powerKw` of powered assets, or how many rules actually executed. `AUTOMATION_ASSET_PROFILES` publishes `powerKw` bands (`automation-assets.ts:53-157`) that are never multiplied into the fuel debit. A 200 L reserve lasts 200 outage-nights against a 3-day, 25%-annual event — fuel scarcity never binds in a 365-day run, so "keeping critical systems running" has no economic tension.
- **F-03 — fuel is charged on the restored night.** `carrying = !power.gridUp && generatorUsable(state)` is computed from the *pre-advance* state (`power-system.ts:89`), while `gridUp` is set to `true` in the returned state when `remaining === 0` (`:93`). On the final nominal outage night the agent pays 1 L even though the grid is restored and (see [stage 4](stage-4-automation-skip.md)) automation already resumes.
- **Wear is not reconciled with outage work.** A generator asset wears one condition point per Night it is used by rules or continuous automation (`automation.ts:232-244,268-272`), independent of outage load. After 100 nights a serviced generator at condition 0 stops being `generatorUsable`, but there is no alert tying "generator worn out" to power loss. [[lat.md/machinery-labor]] [[lat.md/scheduler#Work scheduling#Capital automation]]

## How to fix

1. Add a `refuel_generator` tool (operations domain, phase `M/A/E`) that calls a new `refuelGenerator(state, litres)` engine function: bounded litres, priced at the existing fuel market rate, debiting cash and crediting `generatorFuelL`; verify `get_power_status` echoes the new value. Update the `events.ts:282` notice and the `observe.ts:1902` deadline's `enablingTool` to this tool.
2. Make the burn load-based: `burnL = max(1, sum(powerKw of powered serviced assets) * hoursPerNight * kWhPerL^-1)`, using `AUTOMATION_ASSET_PROFILES.powerKw`; keep 1 L as a documented idle floor.
3. Compute `carrying` after the countdown (`remaining > 0 && !gridUp`) so the restored night is free, and update the invariant/test accordingly.
4. Add a `generator_condition`/`fuel_low` observation alert.

## Evidence

`power-system.ts:28-48,80-122`; `automation-assets.ts:53-157,206-273,281-304,338-372`; `automation.ts:67-70,232-272`; `scheduler/index.ts:986-996`; `automation-effects.ts:476-486`; `events.ts:282`; `observe.ts:1899-1907`. Runtime probe unavailable (environment EIO), see folder README.
