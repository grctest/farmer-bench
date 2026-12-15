# Prompt: The heavy-rain crusting farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: heavy rain after planting crusts the soil, cuts emergence, and forces replant decisions**. The purpose is to find out whether this rain-crusting tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Planting timing and weather losses (crusting emergence loss, stand factors, replant triggers).
- `lat.md/weather.md` — Daily weather, Forecasts (the rain intensity that creates a crusting event).
- `lat.md/spatial-realism.md` — Per-field weather and soil variation behind uneven emergence.
- `lat.md/land-water.md` — Trafficability and field access after heavy rain.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — planting work orders, observation reads, and schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a crust-driven replant operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this rain-exposed farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads forecasts, plants into a rain-prone window, measures crust-induced emergence loss, and acts on population-based replant triggers to recover the stand. It does not optimize fertility, trade grain, or run livestock — crust response is the whole edge, and it never touches a nutrient rate or a price.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_climate`, rainfall and soil state; does the agent see recent rain, soil temperature, and trafficability before planting?
2. **Planting into a rain-prone window** — soil-temperature gate, seedbed and establishment factors, planting work orders binding machines and operators.
3. **Heavy-rain crusting** — does a post-planting heavy-rain day actually apply emergence loss and reduce emerged stand, rather than only printing a notice?
4. **Population assessment** — emerged plants versus target population and the replant trigger; is the trigger surfaced and reachable through tools?
5. **Replant execution** — replant work orders, second seed and labor cost, and a fresh stand with new window effects.
6. **Stand recovery and yield effect** — final population feeding yield factors; is the crust penalty real, reconciled, and settled at harvest?
7. **Profit** — does a fixed-seed 365-day year reward avoiding or replanting crusting, or is emergence loss cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/timing-curves.ts#` (`crustingEmergenceLossFraction`, `crustingStandFactor`, `replantTriggered`, `PLANTING_SLOPES`, `calibratedPlantingSoilTempGate`) — are crust loss and the replant trigger really calibrated and consumed?
- `src/farmbench/engine/soil.ts#` (`isTrafficable`, `soilTrafficabilityReason`) — does post-rain crusting actually block or allow field work?
- `src/farmbench/engine/weather.ts#dailyWeather` — does the daily series produce rain events of crusting intensity?
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` — are crusting, stand loss, and replant wired into the season rather than left as dead code?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do crust warnings, emergence loss, and replant triggers surface with enabling tools before the stand is lost?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit fertility programs, irrigation hardware, pest control, or marketing except where a crusting or replant decision directly changes them. The lens is whether heavy-rain crusting and stand recovery are live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/heavy-rain-crusting-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`, `src/farmbench/engine/emergency-response.ts#REPLANT_YIELD_FACTOR`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`.
- Relevant changed files: `src/farmbench/engine/emergency-response.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/crop-zones.ts`, `src/farmbench/tools/registry-work-order-planting.ts`.
- Resolved since the matching audit: the audit's 'plant refused a crust-thinned stand' and 'run-day vs January day-of-year' items are resolved in the planting tool and the advice tool's Jan-based trigger; the live crust curve is texture-driven.
- Remaining high-priority caveat: [Medium] `get_replant_advice` reads only persisted `stand.crustRain48hMm` (it explicitly ignores caller `rainMmLast48h`), so a morning crust loss can be invisible until the next agronomy pass.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/heavy-rain-crusting-farmer/findings-and-fixes.md`.
