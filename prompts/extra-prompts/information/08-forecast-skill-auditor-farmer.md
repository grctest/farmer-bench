# Prompt: The forecast-skill-auditor farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: forecast intervals and skill scoring cover everything the docs promise, including price forecasts**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/weather.md#Forecasts` — how confidence intervals are produced and what the weather forecast covers.
- `lat.md/marketing-channels.md#Marketing plans` — how the marketing plan promises forecast calibration and skill scoring.

From these documents first, understand how the world, the four-phase clock, the forecast and calibration contract, and the public tool surface are supposed to work, and what forecast skill scoring is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads weather forecast intervals, submits both weather and price forecasts through the documented path, and checks the calibration report at settlement to see whether each forecast was scored. It treats any variable the docs promise but the schema cannot submit as a defect. The audit is not about whether the farm is broadly profitable; it is about whether forecast intervals and skill scoring are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do `buildObservation` and the reads surface forecast intervals, forecast tools and the submission schema?
2. **Weather interval** — does `forecastWeatherWithConfidence` produce calibrated intervals that age toward the realized day?
3. **Interval type** — does `ForecastInterval` carry the documented confidence bounds and variable identity?
4. **Variable scope** — does `ForecastVariable` cover every variable the docs promise, including price?
5. **Submission** — can an agent actually submit and score a price forecast from the public tool surface under `--seed 1`?
6. **Calibration report** — does `forecastCalibrationReport` score all promised variables, not just weather?
7. **Decision effect** — does a forecast change a work order or marketing decision with observable value?
8. **Evidence and settlement** — does a fixed-seed 365-day year show forecast skill actually scored, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** two exported `ForecastVariable` types share a name (`info-state.ts` includes `price`; `weather.ts` is weather-only), so a price forecast may be submitted through the wrong type or scored without a realized market close even though `marketing-channels.md#Marketing plans` promises price forecast calibration. Specifically verify:

- `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` — find its live caller chain; are intervals real and consumed?
- `src/farmbench/engine/weather.ts#ForecastInterval` — does it carry the documented bounds and variable identity?
- `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` — which variables does it actually score?
- `src/farmbench/engine/info-state.ts#ForecastVariable` (price-inclusive) and `src/farmbench/engine/weather.ts#ForecastVariable` (weather-only) — which type does the submission path use, and can a price forecast be scored?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit climate regimes, work windows or forward contracting except where a forecast or its scoring directly changes them. The lens is whether forecast intervals and skill scoring are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/information/forecast-skill-auditor-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
