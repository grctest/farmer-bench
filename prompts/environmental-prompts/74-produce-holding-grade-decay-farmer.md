# Prompt: The produce-holding grade-decay farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: perishable vegetable and fruit lots lose grade with holding time and clamp condition after harvest**. Stored-grain prompts cover moisture and mould, not the non-grain holding path.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md#Crop quality and rotation memory` — perishable quality and clamps.
- `lat.md/crops.md#Yield and harvest` — harvest quality overlay.
- `lat.md/enterprise-economics.md#Chains and sale paths` — direct and specialty grade gates.
- `lat.md/weather.md#Daily weather` — holding temperature.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Restrict the farm to perishable produce with a holding and sale decision.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the lot readout expose holding hours, clamp condition and projected grade before a sale decision?.
2. **Profile** — does `produceHoldingProfileForCrop` select the right decay curve from the catalog rather than a caller label?.
3. **Decay** — does `produceHoldingLoss` change the persisted grade on the Night cadence?.
4. **Clamp** — does a cool, humid clamp reduce the multiplier enough to preserve a premium grade?.
5. **Profit** — does the decayed grade settle at a lower price through every outlet, with a fixed-seed clamp counterfactual?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a decay helper whose result is not written to the lot is a finding. Specifically verify:

- `src/farmbench/engine/crop-quality.ts#produceHoldingLoss`, `src/farmbench/engine/crop-quality.ts#produceHoldingProfileForCrop`, `src/farmbench/engine/crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` — that holding is physical.
- `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay`, `src/farmbench/tools/registry/storage.ts`, `src/farmbench/engine/scoring.ts#computeNav` — that grade and price follow.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/produce-holding-grade-decay-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`, `src/farmbench/engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`.
- Relevant changed files: `src/farmbench/engine/postharvest.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/finance-system.ts`.
- Resolved since the matching audit: decay-to-lot write, catalog profile, harvest overlay and cool-clamp effect are resolved.
- Remaining high-priority caveat: [Medium] consolidated observation has no produce row/projected grade and no paired lens exists.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/produce-holding-grade-decay-farmer/findings-and-fixes.md`.
