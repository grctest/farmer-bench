# Prompt: The dryland-water-stress farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: dryland water stress — dry spells creating stage-weighted ET deficits that cut rainfed yield with no irrigation available as a rescue**. The purpose is to find out whether this narrower rainfed-drought tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Yield and harvest (water-stress yield factors).
- `lat.md/weather.md` — Daily weather, Field weather (rainfall, ET).
- `lat.md/land-water.md` — soil water balance, evapotranspiration, irrigation hazards.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — observation tools and schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a rainfed drought-exposed operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this dryland farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent tracks soil water and evapotranspiration, plants and sizes stands to match stored moisture, and reads stage-weighted drought sensitivity so a dry spell at a critical stage is understood before it is too late. It deliberately does not irrigate, tile-drain, or buy water rights — there is no rescue — and it does not chase fertility or marketing; the drought exposure is the whole edge.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_climate`; does the agent see soil water content, recent rainfall, ET demand, and the forecast dry spell?
2. **Water balance** — does each day update soil water with infiltration, Evapotranspiration, and drainage rather than holding moisture constant?
3. **Deficit formation** — do dry spells actually accumulate an ET deficit relative to crop water demand at each growth stage?
4. **Stage-weighted sensitivity** — is the deficit converted to yield loss through a stage-weighted Ky factor rather than one flat drought penalty?
5. **Rainfed-only isolation** — with irrigation explicitly excluded, does the drought effect stand on its own instead of being masked or rescued by a water tool?
6. **Harvest settlement** — does the water-stress yield factor flow into actual harvested bushels and revenue at settlement?
7. **Profit** — does a fixed-seed 365-day year reward moisture-aware rainfed decisions and punish exposure at sensitive stages, or is drought cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `src/farmbench/engine/yield.ts#etDeficitYieldFactor`, `src/farmbench/engine/yield.ts#waterStressFactor`.
- `src/farmbench/engine/soil.ts#waterStress`, `src/farmbench/engine/soil.ts#updateSoilWithFlux`.
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` — is soil water and ET actually stepped and stress exposed each day?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do soil moisture, ET, and drought stress surface with enabling tools before yield is lost?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit irrigation hardware, water rights, drainage, fertility, or marketing except where a rainfed drought decision directly changes them; irrigation is deliberately excluded as a rescue so the drought effect stays isolated. The lens is whether stage-weighted water stress is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/dryland-water-stress-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/weather.ts#cropCoefficient`, `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`, `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual`.
- Relevant changed files: `src/farmbench/engine/weather.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/tools/registry/events.ts`.
- Resolved since the matching audit: W-03 is resolved: `cropCoefficient` is consumed in the ET path; drought detection, stage Ky and public drought arming are live.
- Remaining high-priority caveat: [High] the `irrigated` flag remains inert, the default seed is dormant, and profit is a fertility proxy.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/dryland-water-stress-farmer/findings-and-fixes.md`.
