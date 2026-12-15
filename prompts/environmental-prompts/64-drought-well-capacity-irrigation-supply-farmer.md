# Prompt: The drought well-capacity irrigation-supply farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: an active drought discounts well capacity and raises pumping energy, so a farm with a valid water right can still be refused irrigation**. Drought prompts cover yield and pasture, not supply-side availability.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md#Water rights` — well capacity and feasibility.
- `lat.md/land-water.md#Irrigation timing` — stage-weighted demand and energy.
- `lat.md/weather.md#Climate regimes` — drought events and severity.
- `lat.md/crops.md#Yield and harvest` — the yield consequence of refused water.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Restrict the farm to irrigated crops drawing from a domestic well under a seeded drought.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the water readout expose drought severity, discounted well capacity and pumping energy before an order is planned?.
2. **Severity** — does `droughtSeverityForState` derive severity from active event state, not a caller label?.
3. **Feasibility** — does `checkIrrigationFeasibility` refuse a pass whose litres exceed discounted capacity, with a specific enabling tool?.
4. **Energy** — does `irrigationEnergyCostCents` charge the higher pumping cost once per delivered litre?.
5. **Profit** — does a fixed-seed drought year show a real yield and cash penalty versus a non-drought counterfactual?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a severity readout that never changes feasibility or price is a finding. Specifically verify:

- `src/farmbench/engine/water-rights.ts#droughtSeverityForState`, `src/farmbench/engine/water-rights.ts#wellCapacityMm`, `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` — that drought is a live supply constraint.
- `src/farmbench/engine/water-rights.ts#irrigationEnergyCostCents`, `src/farmbench/tools/registry/water.ts`, `src/farmbench/engine/scoring.ts#computeNav` — that energy and settlement agree.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/drought-well-capacity-irrigation-supply-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/weather.ts#weatherYearFor`, `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`.
- Relevant changed files: `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/water-operations.ts`, `src/farmbench/engine/weather.ts`, `src/farmbench/tools/registry/water.ts`.
- Resolved since the matching audit: severity→feasibility wiring, valid-right/capacity checks and discharge of clamped passes are live.
- Remaining high-priority caveat: [Medium] drought discounts well capacity but never raises the pumping energy charged per delivered litre.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/drought-well-capacity-irrigation-supply-farmer/findings-and-fixes.md`.
