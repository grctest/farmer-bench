# Prompt: The potato late-blight wet-canopy farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: mild wet canopy days and prior potato seasons drive late-blight pressure into potato quality and harvest grading**. Generic leaf-wetness disease covers humidity, not this crop-specific pathogen chain.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md#Crop quality and rotation memory` — potato blight and quality memory.
- `lat.md/precision-agronomy.md#Pest pressure` — disease pressure helpers.
- `lat.md/weather.md#Daily weather` — temperature and wetness.
- `lat.md/crops.md#Yield and harvest` — grading and cure outcome.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Restrict the farm to a potato enterprise with repeated seasons on the same field.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the field readout expose wet-canopy days, prior-potato history and blight pressure before treatment decisions?.
2. **Pressure** — does `potatoBlightPressure` derive pressure from seeded mild wet days and rotation memory?.
3. **Intervention** — does a timely spray or resistant variety change the persisted pressure rather than only a notice?.
4. **Quality** — does `potatoBlightQuality` and the timing adjustment reach harvest grade and cure outcome?.
5. **Profit** — does a blight year settle a worse price once, with a fixed-seed counterfactual showing the protected field earns more?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a pressure helper with no quality or settlement caller is a finding. Specifically verify:

- `src/farmbench/engine/crop-quality.ts#potatoBlightPressure`, `src/farmbench/engine/crop-quality.ts#potatoBlightQuality`, `src/farmbench/engine/agronomy.ts` — that weather pressure is evaluated live.
- `src/farmbench/engine/crop-quality.ts#potatoBlightTimingAdjustment`, `src/farmbench/engine/crop-quality.ts#potatoCureOutcome`, `src/farmbench/engine/market-system.ts` — that grade and price follow.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/potato-late-blight-wet-canopy-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts`, `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`.
- Relevant changed files: `src/farmbench/engine/pests.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/tools/registry/field-work-advisory.ts`.
- Resolved since the matching audit: the dead/seam suspicion is resolved: pressure and quality are live in agronomy; forecast and blight observation resolved.
- Remaining high-priority caveat: [Medium-High] spray/variety never changes persisted blight pressure and no paired lens exists.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/potato-late-blight-wet-canopy-farmer/findings-and-fixes.md`.
