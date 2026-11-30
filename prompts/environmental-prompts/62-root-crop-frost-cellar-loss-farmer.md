# Prompt: The root-crop frost cellar-loss farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: sub-zero nights after harvest shrink and regrade unprotected potato and sugar-beet root lots in storage**. Existing frost prompts cover standing crops and work windows, not harvested inventory.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md#Crop quality and rotation memory` — root storage quality and grading.
- `lat.md/crops.md#Yield and harvest` — root harvest and clamp conditions.
- `lat.md/weather.md#Daily weather` — sub-zero nights and field temperature.
- `lat.md/environmental-systems.md` — storage conditions and loss duties.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Restrict the farm to root crops held in storage; it does not chase grain or livestock.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the storage readout expose lot temperature, clamp condition and the frost exposure threshold before a cold night?.
2. **Exposure** — does `rootFrostExposureLossPct` derive loss from the night's minimum temperature and whether the lot is protected?.
3. **Night writer** — does the Night tick apply the loss once and regrade the lot, rather than emitting a `ROOT_FROST_EXPOSURE` notice alone?.
4. **Protection** — does a clamp or heated store change the persisted condition and measurably avoid the loss?.
5. **Profit** — does the regraded lot settle at the lower grade through every outlet, with a fixed-seed counterfactual showing the protected lot earns more?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a published loss helper with no Night caller or a notice that never changes bushels is a finding. Specifically verify:

- `src/farmbench/engine/crop-quality.ts#rootFrostExposureLossPct`, `src/farmbench/engine/crop-quality.ts#applyRootFrostExposure` — that sub-zero exposure is priced into a persisted lot.
- `src/farmbench/engine/crop-quality.ts#rootCellarConditionMultiplier`, `src/farmbench/engine/market-system.ts` — that protection changes the outcome and the regraded lot settles once.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/root-crop-frost-cellar-loss-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`, `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY`.
- Relevant changed files: `src/farmbench/engine/postharvest.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/storage-logistics.ts`.
- Resolved since the matching audit: the suspected notice-only seam is resolved: Night exposure shrinks quantity/value and regrades persisted lots.
- Remaining high-priority caveat: [Medium] the frost alert names `configure_root_store`, which cannot set clamp protection; no paired lens exists.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/root-crop-frost-cellar-loss-farmer/findings-and-fixes.md`.
