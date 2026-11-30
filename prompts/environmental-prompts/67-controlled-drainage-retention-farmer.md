# Prompt: The controlled-drainage-retention farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: a blocked tile outlet retains a growing share of rainfall, delaying drainage and field reopening after rain**. Tile-drainage and flood prompts cover installation and blowouts, not the retention factor itself.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md#Drainage` — tiles, outlets and coefficients.
- `lat.md/land-water.md#Water operations` — outlet actions.
- `lat.md/weather.md#Per-field weather and soil settlement` — rain to soil water.
- `lat.md/crops.md#Soil` — trafficability.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Restrict the farm to tile-drained fields where outlet management is the whole edge.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the field readout expose outlet mode, blocked flag, drainage coefficient and trafficability?.
2. **Retention** — does `controlledDrainageRetention` grow with days blocked and bound the retained share from state?.
3. **Physics** — does `effectiveDrainageCoefficientMmPerDay` and `tileDrainageForSoilWater` change the daily water balance on the very next tick?.
4. **Reopening** — does trafficability follow the retained water so field work is genuinely delayed?.
5. **Profit** — does a fixed-seed wet spell show a real work-window and yield cost versus an open outlet?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a retention factor published but not consumed by the field weather tick is a finding. Specifically verify:

- `src/farmbench/engine/water-operations.ts#controlledDrainageRetention`, `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`, `src/farmbench/engine/tile-drainage.ts#drainageTrafficabilityGain` — that management changes physics.
- `src/farmbench/engine/agronomy-field-weather.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/scoring.ts#computeNav` — that physics reaches work windows and value.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/controlled-drainage-retention-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`, `src/farmbench/engine/soil.ts#coverFractionForField`.
- Relevant changed files: `src/farmbench/engine/agronomy-field-weather.ts`, `src/farmbench/engine/tile-drainage.ts`, `src/farmbench/engine/water-operations.ts`, `src/farmbench/tools/registry/water-operations.ts`.
- Resolved since the matching audit: retention factor is consumed by the field weather tick, coefficient respects all management, and outlet tools mutate state.
- Remaining high-priority caveat: [Medium] a blocked outlet still uses a fixed 0.25 derate and the derived retention fraction is unpublished.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/controlled-drainage-retention-farmer/findings-and-fixes.md`.
