# Stage 6 — Consequence

Question: do blocked or forced work cause real breakdowns, delays and costs?

## Design intent

`lat.md/machinery-labor.md#Machinery wear` says hazards and wear constrain execution; `lat.md/scheduler.md` describes pause/resume carry-over.

## What works (source-verified)

- Forced work is priced twice: `applyMachineWear` uses the ×1.5 override multiplier (`machinery.ts:173`) and `terrainFuelUplift` adds +0.1 (`machinery.ts:195`), both only when `trafficOverride === true`.
- Condition loss raises the breakdown hazard: `breakdownHazard` increases with `(100 - condition)/100` (`machinery.ts:266-276`), and `createMachinerySystem` rolls it at Night with `outOfService`/downtime follow-through (`machinery-system.ts:367-407`). So repeated mud work compounds into outages.
- Delays are real: `runScheduler` pauses orders with `paused_weather` and `resumeWeatherPausedOrders` rebinds machines when conditions clear (`scheduler/index.ts:824-849,1328+`); `machinery-system.ts:426-498` pauses frozen orders and emits notices.
- Observation closes the loop: `mudWorkHours` in machinery status and the `MUD_WORK_HOURS` alert (`observe-alerts.ts:1120-1126`) point back to `get_field_status`.

## What is broken / missing for an AI agent

- Wait-vs-force is not priced comparatively: the tool result for `trafficOverride` work does not state the extra wear points/fuel litres versus a paused order, so an agent cannot evaluate patience without source-level knowledge of the multipliers.
- `paused_weather` orders retain their bound machine (`runScheduler` pause path keeps `machineId`), which can crowd out other work until resume; no fee or expiry cost is charged for the delay beyond the generic stale-cancel path (`automation.ts:419-443` uses `isPastAutoCancelThreshold`).

## How to fix

- Add `extraWearPoints`, `extraFuelL` and `extraCostCents` to forced-work results, and a `delayDays` estimate on `WORK_ORDER_PAUSED`.
- Publish `pausedOrdersHoldingMachines` in `get_action_capacity` so the opportunity cost is visible.
