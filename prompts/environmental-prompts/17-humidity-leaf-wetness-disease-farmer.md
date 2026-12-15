# Prompt: The humidity-leaf-wetness-disease-farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: humidity and rain setting canopy leaf-wetness hours that drive disease infection pressure**. The purpose is to find out whether this narrower disease-weather tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/weather.md` — Daily weather (humidity, rain), Field weather.
- `lat.md/precision-agronomy.md` — Pest pressure (disease risk, scouting).
- `lat.md/crops.md` — Greenhouse climate and IPM (humidity-driven disease).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — scouting, spray, and observation tools.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a humidity-driven disease-management operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this disease-weather-aware farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads daily humidity and rain, derives leaf-wetness hours, and uses infection pressure to time scouting and fungicide decisions in field and greenhouse. It does not chase fertility, irrigation hardware, or marketing — humidity-driven disease pressure is the whole edge, and unlike a generic IPM audit it keys on weather-derived wetness rather than fixed calendars.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_climate`; does the agent see humidity, rainfall, and leaf-wetness or infection-pressure indicators?
2. **Humidity signal** — does the daily record carry a real relative humidity distinct from a neutral default that drives wetness?
3. **Leaf wetness** — do humidity and rain actually accumulate leaf-wetness hours rather than a constant?
4. **Infection pressure** — do wetness hours convert into disease infection pressure on the stand?
5. **Decision** — can the agent act on pressure with a scouting or treatment work order that mutates disease state?
6. **Greenhouse parallel** — does greenhouse humidity drive a real disease factor for covered crops?
7. **Profit** — does a fixed-seed 365-day year reward wetness-aware disease control and punish neglect through yield, or is the pressure cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/weather.ts#relativeHumidityForDay`, `src/farmbench/engine/weather.ts#NEUTRAL_RELATIVE_HUMIDITY_PCT` — is humidity non-neutral and variable?
- `src/farmbench/engine/pests.ts#diseaseInfectionPressure`, `src/farmbench/engine/pests.ts#leafWetnessHours`.
- `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor` — does covered-crop humidity matter too?
- `src/farmbench/engine/agronomy.ts#fieldPestQuality` — does disease pressure flow into realized crop quality and yield?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do humidity, wetness, and infection pressure surface with enabling tools before disease hits yield?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit fertility, insect pest identity, irrigation hardware, or marketing except where a humidity-driven disease decision directly changes them. The lens is whether leaf-wetness-driven disease pressure is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/humidity-leaf-wetness-disease-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts`, `src/farmbench/engine/pests.ts#pestObservationAlerts`.
- Relevant changed files: `src/farmbench/engine/pests.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/tools/registry/field-work-advisory.ts`, `src/farmbench/engine/observe-views.ts`.
- Resolved since the matching audit: Y-01 is narrowed: `economicThreshold` is now published by `scout_field`; Y-03 severity factor is live and observation weather is regime-aware.
- Remaining high-priority caveat: [High] pressure is still derived post-settlement and the profit lens is a fixed proxy.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/humidity-leaf-wetness-disease-farmer/findings-and-fixes.md`.
