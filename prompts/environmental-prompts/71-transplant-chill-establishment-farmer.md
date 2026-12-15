# Prompt: The transplant-chill establishment farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: cold nights at transplanting cut the establishment bonus banked when a nursery plug is moved into the field**. Greenhouse and nursery prompts cover the protected phase, not outdoor chill at hand-off.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md#Tillage strategy and field plans` — transplanting and field plans.
- `lat.md/crops.md#Planting timing and weather losses` — cold checks and replant.
- `lat.md/weather.md#Daily weather` — night temperature.
- `lat.md/enterprise-economics.md#Ancillary income` — nursery batch value.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Restrict the farm to transplanted crops with a nursery batch and a field hand-off.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the batch readout expose readiness, night temperature and the planting window before hand-off?.
2. **Weather factor** — does `transplantWeatherFactor` derive establishment from the seeded night cold, not a caller bonus?.
3. **Hand-off** — does `useTransplantBatch` consume one plug batch once and set the field population from the persisted factor?.
4. **Stage consequence** — does a chill-reduced population change stand quality and eventual grade through the planting settlement path?.
5. **Profit** — does a fixed-seed cold night show a real yield and cash loss versus a warm counterfactual?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a weather factor computed but not applied to the field stand is a finding. Specifically verify:

- `src/farmbench/engine/transplants.ts#transplantWeatherFactor`, `src/farmbench/engine/transplants.ts#useTransplantBatch`, `src/farmbench/engine/transplants.ts#TRANSPLANT_CROPS` — that chill is priced at hand-off.
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `src/farmbench/engine/yield.ts#yieldPotential`, `src/farmbench/engine/scoring.ts#computeNav` — that population reaches yield and value.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/transplant-chill-establishment-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`, `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/weather.ts#cropCoefficient`.
- Relevant changed files: `src/farmbench/engine/water-operations.ts`, `src/farmbench/engine/phenology.ts`, `src/farmbench/engine/weather.ts`, `src/farmbench/engine/crop-completion.ts`.
- Resolved since the matching audit: the weather factor is applied to the field stand, hand-off tools exist, the bonus reaches yield/NAV and the nursery card publishes the establishment preview and window forecast.
- Remaining high-priority caveat: [Medium-High] `transplantWeatherFactor` is still regime-blind, stepping only on the seeded night minimum (0.9 at or below 0 C, 0.95 at or below 5 C).
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/transplant-chill-establishment-farmer/findings-and-fixes.md`.
