# Prompt: The soil-class ceiling stones farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: inherent soil grading — class yield ceilings, wet compaction, stone damage, and stale lime — sets a production ceiling no management can erase**. The purpose is to find out whether this soil-grading tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/enterprise-economics.md` — soil class yield ceilings and enterprise returns.
- `lat.md/crops.md` — Soil (grading, compaction, stones, lime).
- `lat.md/precision-agronomy.md` — lime prescriptions and spatial variability.
- `lat.md/land-water.md` — wet ground and trafficability.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — soil-test, lime, and harvest work orders, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a soil-ceiling-aware operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this grading-aware farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads each field's soil class, plans around the yield ceiling, avoids working wet ground that compounds compaction, and accounts for stone damage and stale lime at settlement. It does not chase varieties, trade grain, or run livestock — inherent soil grading is the whole edge, and it never sets a nutrient rate or a price.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Soil class orientation** — does the agent see each field's soil class and its implied yield ceiling?
2. **Class yield ceiling on the crop plan** — does the cap apply to real settled yields rather than documentation only?
3. **Wet-ground compaction uplift** — working wet soil raises compaction and drags yield.
4. **Stone damage and bruise dockage at harvest** — stones damage work and dock quality at settlement.
5. **Stale lime ceiling drag** — old lime stops lifting pH and yield response.
6. **Profit** — does a fixed-seed 365-day year make inherent soil grading consequential regardless of management?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/soil-grading.ts#` (`soilClassYieldMultiplier`, `SOIL_CLASS_YIELD_MULT`) — is the class ceiling actually applied at settlement?
- `src/farmbench/engine/soil-grading.ts#compactionUplift` — does wet-ground work really raise compaction and cost yield?
- `src/farmbench/engine/soil-grading.ts#` (`stoneDamageProbability`, `stoneBruiseDockagePct`) — do stones actually damage work and dock harvest quality?
- `src/farmbench/engine/soil-grading.ts#` (`limeStaleStatus`, `LIME_STALE_SEASONS`) — is stale lime tracked and dragging pH response?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do class, compaction, stones, and lime status surface with enabling tools before the crop plan is locked?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit irrigation hardware, pest control, grain marketing, or livestock except where a soil-grading limit directly changes them. The lens is whether inherent soil grading is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/soil-class-ceiling-stones-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`, `src/farmbench/engine/soil.ts#slopePctForField`.
- Relevant changed files: `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/tools/registry/observability.ts`.
- Resolved since the matching audit: former H-1 (stale-lime drag unreachable) and class-ceiling provenance in `get_soil_report` are resolved; lime state reaches yield.
- Remaining high-priority caveat: [Medium] `buildObservation` still publishes bare `soilClass` and the lens never exercises class ceiling or stale lime.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/soil-class-ceiling-stones-farmer/findings-and-fixes.md`.
