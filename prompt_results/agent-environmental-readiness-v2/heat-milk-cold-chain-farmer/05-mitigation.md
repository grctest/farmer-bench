# Stage 5 - Mitigation

Do the cooling actions mutate tank state rather than only warn?

## What works

- `manage_dairy action=cool_tank` charges `COOL_TANK_COST_CENTS` = 900 and
  sets `herd.tankTempC = TANK_TEMP_TARGET_C` (3 C) - a real mutation
  (`animal-care.ts:1991-2022`).
- `manage_dairy action=service_cooler` charges 4,500 cents and installs
  `servicedCoolerCapacityCPerTick(ambientC)` (ambient-sized, capped at 5 C/tick)
  with `working: true` (`animal-care.ts:2023-2062`).
- `manage_dairy action=bind_tank` binds a delivered, serviceable bulk tank and
  the effective cooler then scales by machine condition and thermostat lapse
  (`dairy-operations.ts#coolerForHerdWithTank`, `bulkTankCoolerCapacityCPerTick`).
- The observation and status expose `coolerWorking`, `coolerCapacityCPerTick`
  and the required capacity, so the agent can see the gap.

## What is broken or missing

1. **No action ends an active cooler-failure event.** `coolerFailure` is the
   event's active window (`livestock.ts:393-397`,
   `isEventActive(state.events, 'cooler_failure', ...)`). Neither
   `service_cooler`, `cool_tank` nor the night-emergency resolution modifies
   `state.events` (`animal-care.ts` contains no event writes), and
   `nextTankTempC` disables removal while the event is active. A paid service
   therefore cannot stop the +3 C/tick rise; `cool_tank` only resets the
   temperature until the next tick. Severity: Medium.
2. **Service capacity is sized to today's ambient and never revisited.**
   `servicedCoolerCapacityCPerTick` is computed at purchase; a hotter later day
   can exceed it with no re-service hint beyond `holdsTarget`.
3. **The tank's thermostat/condition factor is invisible at purchase.** The
   service result publishes `installedCapacityCPerTick` but not the tank
   condition or lapse factor that will scale it in the tick.

## Fixes

- Have `service_cooler` mark the active `cooler_failure` event resolved (or
  add a `servicedTick` that suppresses the failure rise) and report it.
- Publish a capacity-independent target (or re-size on each service) and warn
  when tomorrow's ambient exceeds the installed capacity.
- Include the condition and thermostat factors in the service and status
  payloads.
