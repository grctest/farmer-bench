# Stage 2 - Mode changes and opt-in

Question: do opt-in and mode changes mutate state and charge `CLIMATE_ENERGY_CENTS` on the shared Night pass, including owner-only farms?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Opt-in requires a protected structure | Yes (`PREREQUISITE` otherwise) | `src/farmbench/engine/greenhouse-climate.ts:107-137` | source-verified |
| Opt-in seeds mode/humidity/setpoint/records | Yes | `src/farmbench/engine/greenhouse-climate.ts:121-134` | source-verified |
| Mode change mutates state | Yes, exactly one of vent/heat/closed | `src/farmbench/engine/greenhouse-climate.ts:167-212` | source-verified |
| Mode/setpoint/humidity validation | Yes: mode enum, 2-40 C, 30-95% | `src/farmbench/engine/greenhouse-climate.ts:176-201` | source-verified |
| Fault blocks control | Yes: sensor fault blocks all, heater/vent fault blocks its own mode | `src/farmbench/engine/greenhouse-climate.ts:179-191` | source-verified |
| Night energy charged | Yes, per seam field | `src/farmbench/engine/greenhouse-climate.ts:454-462` | source-verified |
| Owner-only farm still runs it | Yes: labor system is unconditional in the standard set | `src/farmbench/engine/systems.ts:204`; `src/farmbench/engine/labor-system.ts:510` | source-verified |
| Energy charge fails closed on short cash | No - it is skipped silently | `src/farmbench/engine/greenhouse-climate.ts:316-317` | source-verified |
| Base structure energy also charged | Yes via the automation pass, so climate fields pay both | `src/farmbench/engine/automation.ts:784-794`; `src/farmbench/engine/greenhouse-climate.ts:477-493` | source-verified |

## Per-stage trace

- **Tool / schema:** `manage_greenhouse action=enable|climate|disable`, phase `M/A/E` (`src/farmbench/tools/registry/greenhouse.ts:59-111`).
- **Registration / availability:** registry entry (`src/farmbench/tools/registry.ts:134`).
- **Handler:** enable/climate/disable delegate to `enableGreenhouseClimate`, `setGreenhouseClimate`, `disableGreenhouseClimate` (`src/farmbench/tools/registry/greenhouse.ts:60-73,89-111`).
- **Engine mutation:** `withClimate` patches one field's seam (`src/farmbench/engine/greenhouse-climate.ts:94-105`).
- **Scheduler / Night caller:** `advanceGreenhouseNight` is called from `runNightDomainPasses` inside the labor system (`src/farmbench/engine/labor-system.ts:510`); the labor system is always part of `createStandardSystems` (`src/farmbench/engine/systems.ts:204`), so there is no owner-only bypass in the system set.
- **Persisted state / invariants:** `FieldState.greenhouseClimate` (`src/farmbench/engine/state/field-state.ts:57`), validated by `assertGreenhouseState` (`src/farmbench/engine/state/invariants-extra.ts:1002-1059`).
- **Observation / alert:** mode and setpoint in status/field view; fault alert via `greenhouseAlerts` (`src/farmbench/engine/greenhouse-climate.ts:690-699`).
- **Ledger / NAV:** climate energy debits `utilities`, credits `cash` (`src/farmbench/engine/greenhouse-climate.ts:318-321`); base structure energy debits `utilities` from `advanceProtectedNight` (`src/farmbench/engine/protected-cultivation.ts:302-310`).
- **Source symbol:** `setGreenhouseClimate` (`src/farmbench/engine/greenhouse-climate.ts:167`), `chargeGreenhouseEnergy` (line 310).
- **Evidence class:** source-verified.

## What works

Opt-in, mode change, setpoint and target-humidity changes all mutate persisted state and are validated. The Night pass runs on every farm shape because the labor system is unconditional. The weather multiplier makes heat on a cold night cost more than the base rate, and vent on a hot night costs more too (`greenhouseEnergyFactorForDay`, `src/farmbench/engine/greenhouse-climate.ts:292-307`).

## What is broken or missing

1. **Double energy charge.** The automation Night pass posts `Protected-structure energy` for every installed structure (`src/farmbench/engine/automation.ts:784-794`), including fields that carry a climate seam. Later the climate pass sees that posting and skips its own per-structure loop (`src/farmbench/engine/greenhouse-climate.ts:477-493`) but has already charged the mode energy for the same field (`:454-462`). A heated greenhouse therefore pays 900c base + 2,400c+ climate per night. The `climateFieldIds` skip at line 485 shows the intended rule was "climate fields pay climate energy instead of base energy", which the ordering defeats.
2. **Fails open on short cash.** `chargeGreenhouseEnergy` returns the state unchanged when `cashCents < energyCents` (`:316-317`), with no debt, notice or alert. A nearly insolvent agent runs heat for free, and the unrepaired-fault residual debit is skipped the same way (`:356-362`), breaking the documented "waiting out a fault must stay strictly worse than servicing it" invariant (`:43-52`). [Enhancement-pass correction: the residual path does append its `GREENHOUSE_FAULT_CLEARED_UNREPAIRED` notice at `:338-355`; only the 1,500c debit is skipped, so the invariant still breaks but the failure is not silent.]
3. **Faulted heater still billed.** Energy is charged from `climate.mode` regardless of an active fault (`:431-462`), even though a faulted heater provides no control (`inside = outside + 3`, line 434-435).

## Fixes

- In `advanceGreenhouseNight`, charge base structure energy only for structures whose field has no climate seam (move the `climateFieldIds` filter ahead of the aggregate posting), or make `advanceProtectedNight` skip fields present in `climateFieldIds`.
- In `chargeGreenhouseEnergy`, when cash is short, post an observable unpaid-energy notice (and, optionally, defer to an accounts-payable balance) instead of returning silently; apply the same to `postGreenhouseFaultResidual`.
- Charge heat energy only when the heater is not faulted.
