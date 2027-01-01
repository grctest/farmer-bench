# Prompt: The wet-spring planting campaign farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-week lifecycle campaign: a wet spring narrows the planting window, forcing the farmer to sequence fields, switch crops or maturity, rescue nitrogen and decide on replant or prevented planting**. The purpose is to find out whether a season-long planting campaign works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md#Planting timing and weather losses` — planting windows, late-planting yield loss, soil-temperature gates and replant.
- `lat.md/crops.md#Soil` and `lat.md/weather.md#Work windows` — trafficability and field-work windows.
- `lat.md/scheduler.md#Work-order planning helpers` — planting-window and capacity sequencing.
- `lat.md/crops.md#Nutrients and fertilizer` — side-dress/reates and wet-spring nitrogen loss.
- `lat.md/weather.md#Forecasts` — how far ahead an agent can plan a field window.
- `lat.md/information-programs.md#Insurance` — final planting dates and prevented planting when the window closes.

From these documents first, understand what makes a field plantable, how the planting window decays yield, and what the farmer can do when rain keeps them out of the field.

## 2. Adopt the persona

Adopt the perspective of an AI agent running a full spring planting campaign under a wet regime. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Simulate one week at a time for 8–12 weeks: read the forecast, check trafficability, choose which field to plant, decide whether to switch variety/crop, handle a washout and a replant, and decide whether a field qualifies for prevented planting. Track the dates and the yield consequences of every choice.

## 3. Trace the multi-week operational loop

Walk each stage across the campaign and check whether the decisions actually change outcome (not notice-only):

1. **Orientation and plan** — can the agent see all fields, their soil moisture/temperature, the planting window and the remaining work capacity?
2. **Weekly sequencing** — on each simulated week, does the agent weight which field to plant first, and does the scheduler actually sequence those passes rather than accepting all fields at once?
3. **Trafficability and soil temperature** — does a wet field refuse planting (and does a dry day reopen it), with a real date effect?
4. **Late-planting decay** — does planting after the optimum change the yield factor for the actual date, visible before and after the decision?
5. **Crop/variety switch** — can the agent switch hybrid maturity or crop when the window narrows, and does the switch change the planting window, GDD requirement and yield?
6. **Nitrogen rescue** — after wet weather, does a side-dress or inhibitor choice appear with a real cost/efficacy trade-off?
7. **Replant** — does a thin or failed stand trigger a replant decision, and is the replant window deadline honoured with the right seed/cost?
8. **Prevented planting** — when the final planting date passes, can the agent file the prevented-planting path, and does it use a real policy/acres check rather than a free payment?
9. **Capacity and cash** — does the compressed campaign force real scheduling, labour, fuel and cash choices rather than letting everything happen on the ideal day?
10. **Evidence** — does a fixed-seed campaign produce a dated, traceable field sequence whose outcomes differ from a dry-spring control, or is the campaign cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the planting-window and weather-window helpers are live and feed the real decisions. Specifically verify:

- `src/farmbench/engine/timing-curves.ts#plantingDateYieldFactor`, `#soilTemperatureGate`, `#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#replantFeasible`, `#finalPlantingDayForCrop`, `#isPastFinalPlanting`
- `src/farmbench/engine/weather.ts` — forecast, field weather and work-window computation
- `src/farmbench/engine/scheduler/*` — planting-week capacity and work-order sequencing
- `src/farmbench/engine/crop-nutrients.ts` / `src/farmbench/tools/registry/field-work.ts` — side-dress and nitrogen rescue paths
- `src/farmbench/engine/insurance-engine.ts#preventedPlantingCents`, `#preventedPlantingCentsForCrop`
- Confirm the yield factor, planting gate and replant deadline are all derived from current state/date, not caller flags.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the planting-window campaign and its date-driven consequences. Do not audit unrelated crop agronomy beyond what the planting decision touches. Do not weaken a window or yield gate; report the gap instead. Expected rejections (too wet, past final planting) are successful outcomes; a silent late planting is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/wet-spring-planting-campaign/` under `prompt_results/`. Within it create markdown documents mapping each week/stage of the campaign, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, per-week notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed wet-vs-dry comparison showing the observed result.
