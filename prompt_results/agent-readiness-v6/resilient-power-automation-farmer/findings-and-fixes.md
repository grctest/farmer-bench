# Findings and fixes - resilient power and automation

## P-39-01 - Medium - Night auto-resumes an operator pause when its caller-chosen reason reads `machine breakdown`

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/scheduler.ts` `pause_work_order` (`:461-482`) stores the caller `reason` verbatim via `pauseWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:799-822`); `src/farmbench/engine/scheduler/index.ts:1782-1858` filters `paused_operator && pausedReason === 'machine breakdown'` and calls `autoResumeDecision` with `allowOperatorResume: true` (`:1858`).
- **Why:** the documented invariant is that an operator pause is never resumed automatically (`carry-over.ts:737-746`). A free-text reason lets an agent (accidentally) opt into auto-resume, and it is hidden state: the pause looks like any other operator pause.
- **Fix:** add a typed engine-owned pause cause (for example `pauseCause: 'breakdown' | 'operator' | 'weather'`) written by the breakdown path and by `pause_work_order` only for the operator value; key the Night recovery pass on `pauseCause === 'breakdown'` and stop matching on `pausedReason`.
- **Positive regression:** pause an order with `reason: 'machine breakdown'` while the machine is healthy; assert the Night pass does not resume it.
- **Negative regression:** a real breakdown pause (engine-set cause) still resumes after the machine is repaired, with a qualified operator.

## P-39-02 - Medium - Backup power is usable without a transfer-switch asset through the infrastructure generator path

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/infrastructure.ts:200-207` calls `installGenerator` for `kind=generator`; `src/farmbench/engine/power-system.ts#installGenerator` (`:477-518`) sets `autoTransfer: true`; `src/farmbench/engine/power-system.ts#generatorUsable` (`:136-157`) returns `true` when no `generator_auto_transfer` asset exists (`:146-150`).
- **Why:** the automatic-transfer switch is an automation asset with its own capital cost and condition wear. Registering a plain generator gives the same transfer capability for the infrastructure price, and a sold switch (power cleared, so this path needs the infrastructure generator) or an absent switch is treated as healthy. This contradicts the `get_power_status` note ("the transfer switch is installed at purchase") and the `installGenerator` doc ("from an installed automatic-transfer asset").
- **Note:** the still-open M-39-1 as described does not reproduce: the no-asset case returns true, not false.
- **Fix:** in `generatorUsable`, when `power.autoTransfer` is true require an existing `generator_auto_transfer` asset (condition > 0) and return false otherwise; alternatively, make the infrastructure registration install that asset and charge for it.
- **Positive regression:** register a generator, no automation assets: assert `powerAvailable` is false during an outage (or a switch asset exists and was paid for).
- **Negative regression:** buy the full `generator_auto_transfer` bundle: backup works and burns fuel.

## P-39-03 - Low - Reserve "hours at load" ignores the published burn rate

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/power-system.ts#generatorReserveHoursForState` (`:177-184`) versus `#generatorBurnForNight` / `#generatorNightFuelLitres` (`:334-361`, `GENERATOR_BURN_L_PER_KW_NIGHT = 0.05`).
- **Why:** the readout divides litres by kW, while a Night consumes `max(1, kW × 0.05)` litres. A reserve of 200 L at 20 kW is reported as 10 hours but covers 200 nights, so the number is off by orders of magnitude and disagrees with the endurance used by `derivePowerAvailabilityFactor` (`:196-218`).
- **Fix:** compute hours as `fuelL / generatorNightFuelLitres(kW, fuelL) × NIGHT_HOURS` (or relabel the field to litres-per-kW), and reuse the same helper as the availability factor.
- **Positive regression:** a 20 kW generator with 10 L reports the same endurance implied by `generatorNightFuelLitres` (10 nights), not 0.5 hours.
- **Negative regression:** a zero-load farm still reports 0 without dividing by zero.

## P-39-04 - Low - Implementation-map documents named by the prompt are absent

- **Evidence class:** source-verified (directory listing of `lat.md/`).
- **Where:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` do not exist.
- **Why:** stale navigation misleads the agent about current remediation state.
- **Fix:** restore the maps or point the prompts at the current documents.
- **Positive regression:** every `lat.md/...` path in the prompt resolves.
- **Negative regression:** removing a referenced map fails the prompt-lint check.

## Notes

- No Critical or High finding: no money mint, state corruption or dead advertised capability was established. Automation capital, fuel and repair all post through balanced ledger entries.
- The `get_power_status` installed-switch note is treated as resolved per the brief and re-checked in source.
- All runtime behaviour is not re-probed.
