# Prompt: The layer-photoperiod egg-output farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: light hours around the 14-hour stimulatory point multiply egg output, with molt suppressing it further**. Poultry prompts cover bird lifecycle, not the light-to-lay production curve.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md#Poultry lifecycle and hatchery` — layers and lighting.
- `lat.md/livestock-systems.md#Nutrition and growth` — feed and production.
- `lat.md/crops.md#Crop development` — seasonal day length.
- `lat.md/enterprise-economics.md#Chains and sale paths` — how egg grade reaches cash.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Restrict the farm to a layer flock with a controllable light programme.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the flock readout expose light hours, lay multiplier and molt state before production is counted?.
2. **Light programme** — does the agent set light hours through a real tool with bounded cost and a persisted value?.
3. **Lay response** — does `layerLayMultiplier` change the daily egg count from the persisted light hours and molt state?.
4. **Night write** — does `advanceLayerProgramNight` post the egg lot once, with shell quality from feed and health?.
5. **Profit** — does a fixed-seed season show a real revenue difference between maintained and short-day lighting, with molt correctly suppressing output?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a lay multiplier displayed but not applied to the nightly egg lot is a finding. Specifically verify:

- `src/farmbench/engine/poultry.ts#layerLayMultiplier`, `src/farmbench/engine/poultry.ts#STIMULATORY_LIGHT_HOURS`, `src/farmbench/engine/poultry.ts#advanceLayerProgramNight` — that light drives production.
- `src/farmbench/tools/registry/poultry.ts`, `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/scoring.ts#computeNav` — that the egg lot settles and reaches NAV.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/layer-photoperiod-egg-output-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/poultry.ts#poultryFlockObservation`, `src/farmbench/engine/poultry.ts#poultryNextActions`, `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`.
- Relevant changed files: `src/farmbench/engine/poultry.ts`, `src/farmbench/engine/automation-effects.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/species-husbandry.ts`.
- Resolved since the matching audit: lay multiplier reaches the egg lot, molt suppresses output, the light tool has 8–18 h invariants and the programme advances nightly.
- Remaining high-priority caveat: [Medium] status omits the clock/age factor, lighting is still free and no paired lens exists.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/layer-photoperiod-egg-output-farmer/findings-and-fixes.md`.
