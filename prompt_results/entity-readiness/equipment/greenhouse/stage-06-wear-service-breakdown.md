# Stage 6 - Wear, service and breakdown

Verdict: **Partially functional** (source-verified). Finding G2-06.

## Claim under test

Heaters, vents, pumps and sensors can fail, turning a good setpoint into a bad climate. A failure path must remove the affected control from `setGreenhouseClimate`, `advanceGreenhouseNight` must then drive the climate off-target and `greenhouseDiseaseFactor` upward, and `buildObservation` must report the fault with a specific code. Service must be a reachable work order with cost and time, and a broken controller must not still report ideal conditions.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Fault seeding | `GREENHOUSE_FAULT_CHANCE_PER_NIGHT` 0.004, kind heater/vent/sensor, 7-day duration (`advanceGreenhouseNight` 400-440) | source-verified |
| Control blocked | `setGreenhouseClimate` 178-196: sensor fault or setting the faulted component's mode -> `CONTROLLER_FAULT` | source-verified |
| Off-target climate | Faulted inside temperature is `outside + 3` (not setpoint), humidity gets +6 (430-460) | source-verified |
| Disease rises | Higher humidity feeds `greenhouseDiseaseFactor`; degree-hours continue to accrue from the faulted inside temperature | source-verified |
| Status | `greenhouseAlerts` fault alert (high) with `manage_greenhouse action=service`; status publishes the fault object and nextTool | source-verified |
| Service | `serviceGreenhouseClimate` 610-663: 2,500c, once per day (`ALREADY_SERVICED`), requires an active fault, posts one repairs/cash pair, clears it | source-verified |
| Unrepaired expiry | After 7 days the fault self-clears and a 1,500c residual is posted when cash covers it (`GREENHOUSE_FAULT_CLEARED_UNREPAIRED`) | source-verified |

## G2-06 (Medium): a heater fault does not freeze or kill the crop

With a heater fault, `inside = outside + 3` and the field keeps its protected frost buffer (`frostBufferC`, `protected-cultivation.ts`), so a cold night under a failed heater raises humidity/disease but does not produce a freeze loss on the crop. The prompt requires "advanceGreenhouseNight can freeze a crop when heat fails". The climate math is real, but its consequence is disease-only.

Fix: when heat mode is faulted and inside temperature falls below the crop's frost threshold, apply the same frost-kill/quality path as an unprotected field (bounded by the remaining buffer) and publish a freeze alert. Positive regression: a -10 C night with a heater fault kills or discounts a tender transplant. Negative: a serviced heater keeps the crop.

## Notes

- The fault mechanic is otherwise complete: seeded, bounded, observable, priced, idempotent, and worse if ignored.
