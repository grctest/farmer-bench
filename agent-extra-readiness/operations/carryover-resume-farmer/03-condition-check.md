# Stage 3 — Condition check

## Question

Does `resumeConditionsMet` gate auto-resume on real state, or is it an optional check the caller can skip?

## Intended contract (docs)

`carry-over.ts:105-143` defines `resumeConditionsMet` as returning true only when every attached gate is satisfied against observed soil temperature, soil moisture, wind, and forecast rain; an order with no gates always passes. `lat.md/scheduler.md#Carry-over and resume:41` says `autoResumeDecision` is the re-validation state machine that holds an order until fresh conditions are observed.

## What works

- The predicate itself is correct and strict: each gate is checked with the right inequality, `requireObserved` (`:453-464`) rejects non-finite observations, and an un-gated order passes by design (`:115-116`).
- It has live callers: `predictedClearTick` (`:247-262`, used by `get_action_capacity`, `tools/registry/scheduler.ts:196-203`), `autoResumeDecision` (`:366-375`), `autoResumePlan` (`:387-395`), and `canResumePausedOrder` in `engine/commercial-helpers.ts:81-109`.
- When the caller does supply failing observations, the gate works end-to-end: probe `probe-07-loop.ts` `scenario2b` with `{min_soil_temp:99}` and `soilTempC:0` → `resume_work_order` returns `FIELD_NOT_TRAFFICABLE`, order stays `paused_weather`.

## What is broken or missing for an AI agent

- **The gate is opt-in at the mutation boundary.** `resume_work_order` builds `observed` from arguments through `observedFromArgs` (`scheduler.ts:1028`, helper at `:1091-1100`) and only passes it to `autoResumeDecision` when all four numbers are finite. `autoResumeDecision` then checks conditions only under `context.observed !== undefined && !resumeConditionsMet(...)` (`carry-over.ts:366-375`). If the agent omits the arguments, a gated order resumes anyway. Probe `scenario2`: `min_soil_temp:99`, no observed args → `OK`/`active`, `finalConditions` still `{min_soil_temp:99}`.
- **Observed conditions are caller-trusted, not derived from farm state.** The tool never consults `state.fields[].soil.temperatureC`/`waterMm` or weather for the resume check (contrast the separate, read-only `resumeForecastForOrder` at `scheduler.ts:102-141`). Probe `scenario3`: real field soil temperature 10 °C, gate `min_soil_temp:20`, caller claims `soilTempC:99` → `OK`/`active`. A text-only agent can invent a passing observation.
- **The read tool does not check conditions at all.** `get_work_order_resume` (`scheduler.ts:898-902`) calls `autoResumeDecision` without an `observed` field, so a gated order is reported as if ungated. Probe `scenario2`: the read says `hold/NO_OPERATOR` while `resume_work_order` (no args) says `OK/resume` — the two surfaces disagree.
- **The live scheduler path bypasses the predicate entirely** (stage 4): `resumeWeatherPausedOrders` never calls `resumeConditionsMet`. Probe: an order with `{min_soil_temp:99, wind_below:0}` is auto-resumed by a single phase advance (`resumeCount:1`).
- **`canResumePausedOrder` is a gateless echo.** `commercial-helpers.ts:81-109` deliberately builds a probe order with no resume conditions and fixed benign observations, then calls `resumeConditionsMet`, so it always returns `windowOpen`. It has no production caller (only re-exports in `public/engine.ts:352`, `public/engine-finance.ts:24`, and tests), and its probe returns true/false purely from the boolean argument.

## Fix

1. Make observation derivation mandatory and engine-owned: in `resume_work_order`, replace `observedFromArgs(input)` with a resolver that reads `state.fields[].soil` and the seeded forecast (`resumeForecastForOrder` already exists); if caller values are retained for scenarios, mark them `dry_run`-only and never let them override state truth.
2. Pass that derived `observed` into `get_work_order_resume` too (`:898-902`), so the read and mutation paths return the same decision.
3. Route `resumeWeatherPausedOrders` (`engine/scheduler/index.ts:795-846`) through `autoResumeDecision` with a derived `ResumeDecisionContext`, so no resume path can skip the gate.
4. Either wire `canResumePausedOrder` to a real order + observed conditions or delete it and update `lat.md/engine-support.md#Rules and calibration` / the public barrels; do not advertise a helper whose only effect is echoing its boolean argument.

## Evidence citations

`src/farmbench/engine/scheduler/carry-over.ts:105-143,247-262,366-375,453-464`; `src/farmbench/tools/registry/scheduler.ts:102-141,898-917,1028-1034,1091-1100`; `src/farmbench/engine/commercial-helpers.ts:81-109`; `src/farmbench/engine/scheduler/index.ts:795-846`; `lat.md/scheduler.md#Carry-over and resume:41`; probes `probe-07-loop.ts` (`scenario2`, `scenario2b`, `scenario3`) and `probe-07-bounds.ts` (`autoResumeBypass`).
