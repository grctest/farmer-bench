# Prompt: The ambient-humidity aeration farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: weather-driven aeration moisture** whose edge is using ambient temperature and humidity to move grain toward equilibrium moisture without wasting dryer fuel or causing heat damage. The purpose is to find out whether this narrower aeration tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. This is an audit: treat every mechanic as potentially advisory-only or missing and set out to uncover that rather than assuming it works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Yield, harvest moisture, and drying.
- `lat.md/weather.md` — Daily weather, air temperature, and humidity.
- `lat.md/season-workflows.md` — Harvest and post-harvest aeration workflows.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — drying and aeration tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, daily humidity and aeration, work orders, and the public tool surface are supposed to work, and what a weather-aware aeration operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this moisture-smart farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads daily relative humidity, drives grain toward equilibrium with aeration, burns dryer fuel only when needed, and avoids heat-damage dockage. It does not chase livestock or marketing — moisture management is the whole edge, and this audit specifically tests whether weather really moves moisture and fuel and dockage settle, or are advisory only.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see grain moisture, ambient temperature, relative humidity, and aeration state?
2. **Weather humidity** — `relativeHumidityForDay`; does humidity actually vary with daily weather?
3. **Equilibrium** — `aerationEquilibriumMoisturePct`, `aeratedMoisturePct`; does weather move grain moisture toward equilibrium?
4. **Drying** — `estimateDrying`, `dryerBatchFuelGallons`; does the agent burn fuel to hit target moisture?
5. **Heat damage** — `heatDamageShare`; does over-drying dock grade at settlement?
6. **Settlement** — are final moisture and heat damage reflected in delivered bushels and revenue?
7. **Profit** — does a fixed-seed 365-day year reward weather-aware aeration, or is grain moisture cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/drying.ts#` (`aerationEquilibriumMoisturePct`, `aeratedMoisturePct`) — is moisture actually weather-linked?
- `src/farmbench/engine/drying.ts#` (`estimateDrying`, `dryerBatchFuelGallons`) — does drying mutate moisture and burn fuel?
- `src/farmbench/engine/drying.ts#heatDamageShare` — is heat docking real and settled?
- `src/farmbench/engine/weather.ts#relativeHumidityForDay` — is humidity derived from real daily weather?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do moisture and aeration tools surface with enabling schemas?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit field agronomy, livestock, or energy except where an aeration or drying decision directly changes them. The lens is whether ambient humidity drives moisture and settled dockage, or is advisory only.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/ambient-humidity-aeration-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/weather.ts#dailyWeather`.
- Relevant changed files: `src/farmbench/engine/drying.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/engine/weather.ts`, `src/farmbench/engine/observe-alerts.ts`.
- Resolved since the matching audit: the evening moisture hint is resolved; weather-derived equilibrium, fan cost and grade mutation remain live.
- Remaining high-priority caveat: [Medium] heat-damage dockage stays unreachable because nothing writes `dryer.airTemperatureC`, and `aerateGrainLot` still accepts caller-supplied air at the engine boundary.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/ambient-humidity-aeration-farmer/findings-and-fixes.md`.
