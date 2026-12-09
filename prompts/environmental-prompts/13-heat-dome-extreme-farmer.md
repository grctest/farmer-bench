# Prompt: The heat-dome-extreme farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: a catalogued multi-day heat dome — trigger bands, return intervals, and impact bands reshaping a whole season**. The purpose is to find out whether this narrower extreme-heat tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/events-markets.md` — Events (catalogued extremes and impact bands).
- `lat.md/weather.md` — Climate regimes, Daily weather, Field weather.
- `lat.md/validity.md` — catalog validity, calibration, and return intervals.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — observation and event tools with schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a heat-dome-exposed operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this heat-dome-aware farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads the climate-regime and event outlook, knows the trigger bands and return intervals for a catalogued dome, and stages planting so the most sensitive windows avoid the multi-day heat when the regime allows. It does not chase fertility, irrigation hardware, or marketing — surviving and exploiting the extreme is the whole edge, and unlike generic weather audits it tests the catalogued event rather than a single hot day.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_climate`, event reads; does the agent see the regime, the dome trigger bands, and its return interval?
2. **Catalog and probability** — is the dome actually catalogued with magnitude bands, and does the seeded regime draw it with the stated annual probability?
3. **Trigger** — when the multi-day trigger band is met, does an event actually arm and fire across consecutive days?
4. **Impact bands** — do magnitude bands map to real stress on development, flowering, and yield rather than a notice-only message?
5. **Compounding** — does the heat dome interact with other events through a compound factor rather than being ignored?
6. **Settlement** — do the extreme's effects flow into harvested bushels, revenue, and any disaster assistance where applicable?
7. **Profit** — does a fixed-seed 365-day year make the heat dome consequential and reward planning around it, or is it cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`, `src/farmbench/engine/calibrated-weather.ts#extremeEnabled`, `src/farmbench/engine/calibrated-weather.ts#extremeAnnualProbability`.
- `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES` — is the dome's magnitude band defined and reachable?
- `src/farmbench/engine/events.ts#compoundEventFactor` — does the dome compound with overlapping events?
- `src/farmbench/engine/weather.ts#applyClimateRegime` — does the regime actually inject the dome's multi-day temperatures into daily weather?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do dome triggers, bands, and event status surface with enabling tools before impact?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit flood, hail, or wind events except where they compound with the dome, and do not chase fertility or marketing. The lens is whether the catalogued heat dome is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/heat-dome-extreme-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/events.ts#HEAT_DOME_REQUIRED_HOT_DAYS`, `src/farmbench/engine/events.ts#hotDayStreak`, `src/farmbench/engine/events.ts#activeHazardCount`, `src/farmbench/engine/events.ts#compoundLossFactor`.
- Relevant changed files: `src/farmbench/engine/events.ts`, `src/farmbench/engine/events-breadth.ts`, `src/farmbench/engine/calibrated-weather.ts`, `src/farmbench/tools/registry/events.ts`.
- Resolved since the matching audit: D-05 is resolved: the strict `===5` gate is now `>=`, and the dome now arms after the calibrated multi-day streak (`HEAT_DOME_REQUIRED_HOT_DAYS = 5`). Per-crop flowering heat-kill is decoupled from the dome constant and reads `floweringHeatMinimumHotDays()`; D-06 interval/severity publishing and public arming are live.
- Remaining high-priority caveat: [High] the dome still cannot fire from weather on the audit seeds and severity/compounding do not reach crop stress; profit is a proxy.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/heat-dome-extreme-farmer/findings-and-fixes.md`.
