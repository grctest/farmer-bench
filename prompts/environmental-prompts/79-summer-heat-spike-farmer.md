# Prompt: The summer heat-spike farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: a seeded summer heat spike adds several degrees to daily maximum and minimum temperature and reaches crops, livestock and worker safety**. Heat-dome prompts cover a named extreme, not the routine probabilistic spike.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/weather.md#Daily weather` — maximum and minimum temperature.
- `lat.md/weather.md#Climate regimes` — seeded extremes and probability.
- `lat.md/crops.md#Planting timing and weather losses` — flowering heat.
- `lat.md/community-welfare.md#Animal care` — livestock heat load.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Restrict the farm to summer crops and livestock exposed to a seeded heat spike.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the climate readout disclose the probability and band of a spike before the hot day?.
2. **Trigger** — does the seeded draw add the published maximum and minimum uplift only on eligible summer days?.
3. **Crop reach** — does the higher maximum temperature change flowering heat loss and final grade on the affected field?.
4. **Animal and worker reach** — does the spike raise heat load or safety risk through the documented bands, with an enabling mitigation?.
5. **Profit** — does a fixed-seed spike year settle a real loss versus a counterfactual seed without the spike?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a spike probability used only to publish a notice, never to alter daily weather, is a finding. Specifically verify:

- `src/farmbench/engine/weather.ts#HEAT_SPIKE_PROBABILITY`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/weather.ts#climateRegimeForYear` — that the spike reaches realised temperature.
- `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/scoring.ts#computeNav` — that temperature reaches yield, health and value.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/summer-heat-spike-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/events.ts#HEAT_DOME_REQUIRED_HOT_DAYS`, `src/farmbench/engine/events.ts#activeHazardCount`, `src/farmbench/engine/weather.ts#cropCoefficient`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/weather.ts#heatSpikeUpliftC` (single-owner draw shared by both regime appliers), `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor`.
- Relevant changed files: `src/farmbench/engine/weather.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/safety-system.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe-alerts.ts`.
- Resolved since the matching audit: the central notice-only suspicion is resolved: spike temperature reaches flowering yield, livestock intake and worker injury through `weatherForRunDay`, and the band is now published as `spikeProbabilityBand`.
- Remaining high-priority caveats: `heatSpikeUpliftC` is still regime-blind (constant `HEAT_SPIKE_PROBABILITY`), `observe-views.ts` duplicates the weather constants as literals, no spike toggle exists in run config, `heatInjuryFactor` is uncapped and humidity-blind, and no `heat_safety` alert is emitted.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/summer-heat-spike-farmer/findings-and-fixes.md`.
