# Prompt: The hay-windrow-weather farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: rain, humidity and heat during cutting and curing drive windrow drying, bale moisture, storage spoilage and wet-bale combustion**. The purpose is to find out whether the forage tech tree works end-to-end through the public tool surface over a full season.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md#Forage enterprise` — cutting, baling and forage storage choices.
- `lat.md/weather.md#Daily weather` — seeded rain, humidity and heat that drive moisture.
- `lat.md/weather.md#Forecasts` — what the agent can see before choosing a cut window.
- `lat.md/crops.md#Yield and harvest` — how field loss and quality reach the lot.
- `lat.md/environmental-systems.md#Environmental readiness integration` — how environmental quality reaches scoring.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do status tools expose seeded cuts, windrow moisture, storage lots and capacity, and the feed budget before a cut is chosen?.
2. **Cut window** — does the cut start derive moisture from seeded weather rather than a caller-declared quality label?.
3. **Night cure** — does the Night pass dry windrows on the forage stream and charge spoilage independently?.
4. **Baling gate** — does the bale action refuse wet hay, respect storage capacity, mint provenance and an ordinary `hay` lot, and cap combustion loss?.
5. **Outcome** — does a fixed-seed year show a real feed, cash or loss delta, and are forged moisture labels rejected?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/forage.ts#FORAGE_CROPS`, `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE`, `src/farmbench/engine/forage.ts#advanceForageNight` — that storage physics run on real Night ticks.
- `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion`, `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` — that cut and bale are exposed and wired.
- `src/farmbench/engine/forage.ts#forageAlerts` — that the agent sees moisture and combustion risk before the cut.
- `src/farmbench/engine/weather.ts#dailyWeather` — that seeded weather drives windrow moisture.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/hay-windrow-weather-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`.
- Relevant changed files: `src/farmbench/engine/forage.ts`, `src/farmbench/engine/drying.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/tools/registry/field-work.ts`.
- Resolved since the matching audit: weather-derived cut moisture, real Night cure, capped combustion and provenance lot are live; no prior finding was resolved.
- Remaining high-priority caveat: [Medium] cuttable stands are narrower than public forage crop ids and no forage counterfactual exists.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/hay-windrow-weather-farmer/findings-and-fixes.md`.
