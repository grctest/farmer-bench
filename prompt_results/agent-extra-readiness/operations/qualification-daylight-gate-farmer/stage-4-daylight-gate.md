# Stage 4 - Daylight gate

## How daylight is enforced

- `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity` (`capacity.ts:476-524`) computes `fieldHours`: for interactive phases, `overlapWithDaylight(window.startHour, window.endHour, daylightHoursForRunDay(day))` (`:504-506`, `:1032-1046`); at night it is the full window only when `nightLights` is installed from state (`:508-512`, `nightLightsForState` `capacity.ts:344-351`), otherwise 0.
- `runScheduler` receives `capacity.fieldHours` (`index.ts:2451-2460`) and every binding pass is guarded by it: active dispatch (`index.ts:1196`), queued dispatch (`:1228` region), carry-over resume (`:1627` returns early when `fieldHours === 0`).
- At night, `availableOperatorIds` (`index.ts:1898-1935`) applies the overtime band instead of daylight: owner overtime cap and per-hand daily shift cap.

## Is it per operator?

No - daylight is a phase-level gate shared by all operators; individual differences come from shift caps and overtime bands, not from a per-operator sunrise/sunset window. For a single farm with one clock this is equivalent, and it matches the documented design in `lat.md/environmental-systems.md#Worker safety` (heat/fatigue hazards) and `lat.md/scheduler.md#Scheduling loop` ("honors daylight").

## What works

The gate is real: with zero daylight overlap and no lights, field work does not bind or progress, and `daylightLegal` publishes it to the agent (`observe-views.ts:1662`).

## What is missing

- The observation publishes only a boolean; the daylight hours and the phase window are not on the order, so the agent cannot tell how much daylight remains (F3).
- `availableOperatorIds` passes the whole phase `fieldHours` into `workerAvailable` (`index.ts:1924`, `labor.ts:465-476`), which can exclude a short-shift hand for the whole phase even though one order books only `HOURS_PER_ORDER_PHASE_TICK = 2` (`labor.ts:494`) - F4.
