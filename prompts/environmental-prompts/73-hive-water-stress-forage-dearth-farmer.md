# Prompt: The hive-water-stress forage-dearth farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: a colony's daily water draw and a drought-driven nectar dearth jointly cut honey gain and colony health**. Bee weather prompts cover foraging conditions, not water as a separate apiary resource.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md#Apiary` — colony state, ration and water.
- `lat.md/livestock-systems.md#Species-specific husbandry` — bee husbandry.
- `lat.md/weather.md#Daily weather` — heat and drought.
- `lat.md/enterprise-economics.md#Apiary quality` — honey grade and value.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Restrict the farm to an apiary under hot dry conditions.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the apiary readout expose colony water reserve, dearth floor and the next enabling water action?.
2. **Draw** — does `consumeColonyWater` debit the documented litres per tick from persisted colony state?.
3. **Stress** — does a dry colony lose health and nectar gain through the published stress factor while forage is in dearth?.
4. **Refill** — does the water action restore the reserve once with a real cost, and can it be repeated under a unique id?.
5. **Profit** — does a fixed-seed hot dry period show a real honey and colony-health loss versus a watered counterfactual?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a water reserve displayed but not consumed by the Night tick is a finding. Specifically verify:

- `src/farmbench/engine/bees.ts#consumeColonyWater`, `src/farmbench/engine/bees.ts#COLONY_WATER_L_PER_TICK`, `src/farmbench/engine/bees.ts#COLONY_WATER_STRESS_HEALTH_PER_TICK`, `src/farmbench/engine/bees.ts#COLONY_WATER_STRESS_NECTAR_FACTOR` — that water is a live resource.
- `src/farmbench/engine/bees.ts#colonyWaterObservation`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/engine/scoring.ts#computeNav` — that stress reaches the agent's view and honey value.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/hive-water-stress-forage-dearth-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`.
- Relevant changed files: `src/farmbench/engine/bees.ts`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`, `src/farmbench/engine/observe-views.ts`.
- Resolved since the matching audit: reserve consumption, stress factor, enabling water action and the observation helper are resolved; the water haul is costed and idempotent, `waterStressed` is published, and dearth also responds to drought severity.
- Remaining high-priority caveat: [Medium-High] water draw stays flat (no heat, drought or colony-size term) and a near-full tank still pays for litres it cannot hold.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/hive-water-stress-forage-dearth-farmer/findings-and-fixes.md`.
