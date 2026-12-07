# Stage 5 — Mitigation

Cooling actions and whether they mutate tank state rather than only warn.

## What works

- `manage_dairy action=service_cooler` charges `COOLER_SERVICE_COST_CENTS` and writes `herd.cooler` with an ambient-sized `capacityCPerTick`, `working: true` and service day ([[src/farmbench/tools/registry/animal-care.ts]]).
- `manage_dairy action=cool_tank` charges `COOL_TANK_COST_CENTS` and sets `herd.tankTempC = TANK_TEMP_TARGET_C` immediately.
- `calibrate_equipment kind=thermostat` clears the thermostat lapse factor through `bulkTankCoolerCapacityCPerTick`.

## What is broken or missing

- No action ends a cooler-failure event. The tick's `coolerFailure` comes from `isEventActive(state.events, 'cooler_failure', ...)` ([[src/farmbench/engine/livestock.ts#updateLivestock]]), while `service_cooler` only sets `herd.cooler.working`. During an active event the tank keeps warming 3 C/tick and dumping even right after a service call.
- `cool_tank` is a one-shot reset; if the event persists it warms again on the next tick, so the agent can only pay repeatedly with no durable fix.

## How to fix

Let a completed `service_cooler` (or a repair action) clear or suspend the `cooler_failure` event for the herd, and surface the event id in status so the agent knows which action ends it. See F-H1.
