# Prompt: The greenhouse-climate-ipm farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: a protected structure's vent, heat and closed modes integrate outside weather into humidity, disease pressure, beneficial releases and nightly energy cash**. The purpose is to find out whether the protected-cultivation seam is live end to end.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md#Greenhouse climate and IPM` — modes, humidity, disease and beneficial releases.
- `lat.md/weather.md#Daily weather` — outside temperature and humidity driving the seam.
- `lat.md/weather.md#Field weather` — field-level conditions for the greenhouse site.
- `lat.md/precision-agronomy.md#Beneficial insects` — scouting and release mechanics.
- `lat.md/crops.md#Crop development` — warm degree-hours and crop quality.
- `lat.md/tool-catalog.md#Crop and animal expansion` — the exposed greenhouse actions.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does status expose the current mode, inside humidity, controller fault and energy rate?.
2. **Mode changes** — do opt-in and mode changes mutate state and charge `CLIMATE_ENERGY_CENTS` on the shared Night pass, including owner-only farms?.
3. **Night integration** — does the Night pass blend outside relative humidity and allow drift past the 78% mould threshold?.
4. **Scouting and release** — is sticky-card scouting noisy, does a beneficial release reduce pressure, and does a high count raise an alert?.
5. **Heat carry** — do warm degree-hours reach crop quality on heat nights, and are forged mode or humidity arguments ignored?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate`, `src/farmbench/engine/greenhouse-climate.ts#setGreenhouseClimate`, `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` — that the seam is created and advanced from state.
- `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactorForDay`, `src/farmbench/engine/greenhouse-climate.ts#greenhouseSettlementDiseaseFactor`, `src/farmbench/engine/greenhouse-climate.ts#CLIMATE_ENERGY_CENTS` — that humidity and energy have real consequences.
- `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/weather.ts#fieldWeather` — that outside weather is consumed.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/greenhouse-climate-ipm-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`, `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/phenology.ts#solarGddModifier`.
- Relevant changed files: `src/farmbench/engine/beneficials.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/phenology.ts`, `src/farmbench/tools/registry/field-work-advisory.ts`.
- Resolved since the matching audit: the shared Night caller, weather-blended humidity and settlement factor are verified; none of the five findings was resolved.
- Remaining high-priority caveat: [Medium] night climate energy fails open when cash is short and no paired climate/IPM lens exists.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/greenhouse-climate-ipm-farmer/findings-and-fixes.md`.
