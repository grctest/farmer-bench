# Prompt: The soil-texture water physics farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: inherent soil texture sets field capacity, wilting point, infiltration, and hydraulic conductivity, changing irrigation need and drought risk**. The purpose is to find out whether this soil-physics tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Soil (texture, field capacity, wilting point).
- `lat.md/land-water.md` — Water rights, irrigation gates, and allocation.
- `lat.md/enterprise-economics.md` — irrigation cost and enterprise returns.
- `lat.md/weather.md` — rain events and drought risk.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — irrigation work orders and observation tools, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a texture-aware irrigation operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this physics-aware farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads each field's texture, reasons about infiltration and water holding, and times irrigation and fieldwork around real stress onset. It does not chase varieties, trade grain, or run livestock — texture-driven water physics is the whole edge, and it never sets a fertilizer rate or a price.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Field soil texture orientation** — does the agent see each field's texture and its derived water properties?
2. **Infiltration of a rain event** — rain enters at texture-limited capacity and the excess runs off.
3. **Water holding and stress onset** — available water between field capacity and wilting point drives real stress.
4. **Trafficability and irrigation decisions** — texture changes work windows and irrigation need.
5. **Yield and profit** — does a fixed-seed 365-day year make texture-driven water physics consequential?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/soil.ts#` (`createSoil`, `fieldCapacityMmForTexture`, `wiltingPointMmForTexture`) — are texture-derived water limits real and exposed?
- `src/farmbench/engine/soil.ts#` (`infiltrationCapacityMm`, `hydraulicConductivityMmPerHour`) — does rain actually infiltrate at texture-limited rates?
- `src/farmbench/engine/soil.ts#waterStress` — does stress actually bite when available water is exhausted?
- `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier` — is the texture/class yield effect applied at settlement?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do texture properties, stress, and irrigation need surface with enabling tools before yield is lost?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit tillage policy, fertility programs, pest control, or grain marketing except where a texture-driven water decision directly changes them. The lens is whether soil-texture water physics is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/soil-texture-water-physics-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#slopePctForField`, `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`.
- Relevant changed files: `src/farmbench/engine/soil.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/agronomy-field-weather.ts`, `src/farmbench/engine/observe-views.ts`.
- Resolved since the matching audit: former F1 flat infiltration cap is resolved: production flux now passes `hours: 6`, so texture-limited infiltration reaches live soil water.
- Remaining high-priority caveat: [Medium] texture-derived observation fields still lack an evidence flag and the published lens remains a generic soil proxy.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/soil-texture-water-physics-farmer/findings-and-fixes.md`.
