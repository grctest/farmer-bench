# Stage 4 — Daylight gate

## Question

Are only operators inside daylight hours considered for binding?

## Intended contract (docs)

`lat.md/scheduler.md#Scheduling loop` (line 35) says the scheduler "honors daylight". `lat.md/core-primitives.md#Calendar` (line 29) names `daylightHoursForRunDay`. `lat.md/machinery-labor.md#Labor` and `lat.md/simulation.md#Phase clock` (line 11) define morning/afternoon/evening as interactive and night as non-interactive. `lat.md/scheduler.md#Capacity` (line 29) describes per-phase capacity as the daylight throttle.

## What works

- **Daylight is a live, applied capacity throttle.** `phaseCapacity` (`scheduler/capacity.ts:92-129`) computes `fieldHours` as the overlap of the phase window with `daylightHoursForRunDay(clock.day)`. Probe `out-04`: run day 1 morning 5.5h / afternoon 5h / evening 0.5h / **night 0h**; day 172 (summer) evening 1.76h; day 355 evening 0.25h. Night has zero field hours (no `nightLights`), so no work can progress there.
- **The daylight value is observable.** `date.daylightHours` is published in every observation (`observe.ts:2126`, probe `out-01`/`out-04`).
- **Evening-edge binding works.** Probe `out-04`: `activate_work_order` at the evening phase returns `OK` and the order becomes `active`; the small daylight overlap simply limits how far it progresses that tick.
- **Scheduler is the consumer.** `createSchedulerSystem` calls `phaseCapacity` (`scheduler/index.ts:988`) and passes `dispatchHours` to `runScheduler` (line 1140), so daylight changes the hours available to every bound order.

## What is broken or missing for an AI agent

- **There is no per-operator daylight eligibility at all.** `operatorQualifiedForOperation` takes no clock/daylight input; probe `out-04` shows `operatorQualifiedForOperation(W-1, till)` and `harvest` are `true` at a `night` clock. Daylight is modelled as a global phase-hours scalar applied to *all* operators identically, not as a gate on who may bind.
- **The work-order view does not pair a binding with its daylight window.** The agent sees `date.daylightHours` globally and `operatorId` on the order, but no `daylightEligible`/`fieldHours` field on the order, so it cannot verify "this binding happened inside daylight" from the order status alone.
- **Design mismatch with the persona's premise.** The prompt asks whether "only operators inside daylight hours" bind; the implementation enforces daylight by limiting *work hours*, not by excluding operators. This is internally consistent with `lat.md/scheduler.md#Capacity`, but the documentation never says daylight is not a per-operator gate, so an agent reading "honors daylight" may expect an eligibility signal that does not exist.

## Fix

1. Document explicitly in `lat.md/scheduler.md#Scheduling loop` that daylight is enforced as `phaseCapacity.fieldHours`, not as a per-operator binding gate, so the contract is unambiguous.
2. If a per-operator daylight check is intended, add `clock`/`fieldHours` to `operatorQualifiedForOperation` and reject bindings when `fieldHours === 0` at the current phase; otherwise add a `daylightFieldHours` field to `WorkOrderObservation` for observability.
3. Add a test asserting a night-phase binding cannot make progress (already true via `fieldHours = 0`) and an evening binding can, so the behaviour is pinned.

## Evidence citations

`src/farmbench/engine/scheduler/capacity.ts#phaseCapacity:92-129`; `src/farmbench/core/calendar.ts#daylightHoursForRunDay:121-132`; `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:981,988,1140`; `src/farmbench/engine/observe.ts#resolveDate:2109-2127`; `--seed 1` probe `probes/out-04-daylight.json`.
