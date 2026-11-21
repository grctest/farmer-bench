# Stage 4 — Heat and ergonomics

Intended behavior: live daily temperature above `HEAT_STRESS_TEMP_C` raises the Night hazard, repetitive work beyond `ERGONOMIC_HOURS_THRESHOLD` adds a strain hazard, and the agent can rotate/rest crews (and rest the owner) to manage exposure. The intent is in `lat.md/environmental-systems.md#Worker safety`, `lat.md/community-welfare.md#Owner wellbeing` and `lat.md/livestock.md#Owner load and wellbeing`.

## What works now

- **Live-temperature heat factor is computed and applied to workers.** `heatInjuryFactor(tMaxC) = 1 + max(0, tMaxC - 32) * 0.08` (`src/farmbench/engine/safety-system.ts:32-39`); the worker Night roll reads `dailyWeather(seed, clock.day).tMaxC` and passes the result into `rollInjury` (`src/farmbench/engine/labor-system.ts:677-693`), where it multiplies the traumatic-injury rate (`:125-127`).
- **Repetitive-strain hazard is real.** `ergonomicInjuryRate(hours, fatigue)` adds risk only beyond `ERGONOMIC_HOURS_THRESHOLD = 6`, capped at 0.002 (`src/farmbench/engine/safety-system.ts:19-30`); the worker Night roll draws it on the `labor` `ergonomic` stream and can produce a `strain` injury with 2–4 days remaining (`src/farmbench/engine/labor-system.ts:109-123`).
- **Owner overload/injury model is live.** `ownerInjuryProbability` folds fatigue, sleep debt, overload, night hours and health into a capped probability (`src/farmbench/engine/wellbeing-system.ts:199-214`); `slipRate` and `workOrderSlipRate` price fatigue/stress (`:165-191`); `REST_DAY_AFTER_DAYS = 7` and `SUSTAINABLE_DAILY_HOURS = 10` drive status advice (`:12-15,248-264`).
- **Rest/rotation tools exist.** `set_worker_schedule` accepts `shiftHours` (1–12) and `timeOffDays` (0–60) to rotate a hand out of long shifts (`src/farmbench/tools/registry/labor.ts:539-596`); `rest_until_fit` advances the owner until recovered (`src/farmbench/tools/registry/labor.ts:443-446`, `src/farmbench/runner/dispatcher.ts:1263`). This is the owner-recovery path added in the final remediation pass (`lat.md/agent-readiness.md#Final remediation pass`).
- **Owner injury has deterministic recovery and blocked capabilities.** Severity, `recoveryDaysRemaining`, `cause` and `blockedCapabilities` are set at Night and published to `get_owner_status` and the observation owner view (`src/farmbench/engine/labor-system.ts:321-333`; `src/farmbench/engine/wellbeing-system.ts:366-373,433-474`; `src/farmbench/engine/observe.ts:1224-1244`). The dispatcher blocks owner-only hazardous tools with `OWNER_CAPABILITY_BLOCKED` and offers hire/delegate alternatives (`src/farmbench/runner/dispatcher.ts:1024-1050`).

## What is broken or missing now

- **Exposure is not observable as a safety metric.** Heat depends on `tMaxC` (readable via `get_weather_forecast`, but the 32 C threshold is unpublished), and strain depends on that day's `hoursWorked` reconstructed from pay (`src/farmbench/engine/labor-system.ts:673-676`). No tool reports a worker's heat factor or accumulated strain exposure, and `get_safety_status` has neither (`src/farmbench/tools/registry/observe.ts:1155-1178`). **WSP-3.**
- **The owner Night roll omits the heat factor.** The worker roll multiplies by `heatInjuryFactor` (`src/farmbench/engine/labor-system.ts:680-692`), but the owner roll at `:299-313` uses only `ownerInjuryProbability * exposure.multiplier * ppeHazardFactor`. A heat-exposed owner (e.g. a `heat` exposure event, `src/farmbench/engine/owner-exposure.ts:14-20`) does not get the live-temperature multiplier. **WSP-4.**
- **Strain ignores protection and certification.** As in stage 3, the ergonomic draw is not discounted by PPE or certs (`src/farmbench/engine/labor-system.ts:109-123`). **WSP-4.**
- **`heroScheduleDetected` is unwired.** It is only exported from `src/farmbench/engine/wellbeing-system.ts:222-235` and re-exported in public barrels; no production caller consults it, so the "hero schedule" pattern does not itself raise a risk signal beyond the ordinary fatigue terms in `ownerInjuryProbability`. Info-level.
- **No worker "rest" action beyond schedule/time-off.** There is no tool that directly reduces a worker's fatigue or clears an injury; recovery is automatic over `daysRemaining` (`src/farmbench/engine/labor.ts#updateWorkerDay`). The agent manages exposure only indirectly through `set_worker_schedule` and crew size. Info-level; consistent with the docs, which promise rotation rather than a rest button.

## Exact fixes

- Add explicit heat/strain exposure fields to `get_safety_status` or `buildObservation`, computed from the same `heatInjuryFactor`/`ergonomicInjuryRate` helpers the Night roll uses, with `enablingTool` values `set_worker_schedule` and `rest_until_fit` (`src/farmbench/tools/registry/observe.ts:1155-1178`, `src/farmbench/engine/observe.ts:858-910`).
- Apply `heatInjuryFactor(dailyWeather(seed, clock.day).tMaxC)` to the owner Night probability at `src/farmbench/engine/labor-system.ts:299-313`, mirroring the worker path at `:680-692`.
- Discount the ergonomic draw by `ppeFactor` and the certified multiplier at `src/farmbench/engine/labor-system.ts:109-123` (see WSP-4 fix).
- Publish `HEAT_STRESS_TEMP_C` and `ERGONOMIC_HOURS_THRESHOLD` in the `get_safety_status` / `get_weather_forecast` tool descriptions (`src/farmbench/engine/safety-system.ts:20,33`).

**Stage verdict:** exposed, reachable and functional for both hazard families; exposure is inferable but not surfaced, and the owner heat path plus protection coverage are incomplete. See WSP-3 and WSP-4.
