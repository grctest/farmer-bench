# Prompt: The flowering-heat-shatter farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: heat at flowering and late-season dryness — heat at anthesis cutting grain set and dry weather driving shatter loss before harvest**. The purpose is to find out whether this narrower heat-and-shatter tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Planting timing and weather losses, Yield and harvest.
- `lat.md/weather.md` — Climate regimes, Daily weather (temperature extremes).
- `lat.md/season-workflows.md`, `lat.md/information-programs.md` — stage timing and coverage deadlines.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — observation tools and schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a flowering-heat-aware operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this heat-aware farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent tracks GDD stage progression, watches forecast heat around flowering, and uses planting date to steer anthesis away from hot windows while watching late-season dryness for shatter risk. It does not optimize fertility, irrigate to cool canopies, or market grain — flowering heat and shatter are the whole edge, and unlike generic timing audits it focuses on the reproductive stage rather than emergence.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_climate`, forecast reads; does the agent see GDD progress, predicted flowering date, and heat/dryness outlook?
2. **Stage tracking** — do GDD-driven stages actually reach anthesis so a heat event can be tied to the sensitive stage rather than to the calendar?
3. **Planting steer** — do planting work orders shift flowering date so early or late heat exposure changes the yield outcome?
4. **Flowering heat** — does a hot day during flowering actually cut grain set via a stage-specific factor, and is it fatal at extreme heat?
5. **Late dryness and shatter** — does late-season dry weather produce a shatter loss that reduces standing crop before harvest?
6. **Harvest settlement** — do the heat and shatter factors flow into real harvested bushels and revenue?
7. **Profit** — does a fixed-seed 365-day year reward dodging anthesis heat and shatter losses, or are these factors cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES`, `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor`, `src/farmbench/engine/timing-curves.ts#shatterLossFactor`.
- `src/farmbench/engine/phenology.ts#stageForGdd` — is the flowering stage actually identified so heat can be applied at anthesis?
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` — is anthesis heat kill applied to the stand and carried through to harvest?
- `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` — are flowering heat and late dryness extremes calibrated to realistic bands?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do stage, heat, and shatter risk surface with enabling tools before the loss is locked in?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit fertility, irrigation hardware, pest control, or marketing except where a flowering-date decision directly changes them. The lens is whether flowering heat and shatter loss are live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/flowering-heat-shatter-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`.
- Relevant changed files: `src/farmbench/engine/phenology.ts`, `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/crop-completion.ts`.
- Resolved since the matching audit: F-04 stage mismatch is resolved via the crop-to-rule-stage mapping; F-05 perception improved via field harvest outlook and the calibrated shatter curve is live.
- Remaining high-priority caveat: [High] defining grain heat thresholds are unreachable on the audit seeds and profit is an injected-yield proxy.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/flowering-heat-shatter-farmer/findings-and-fixes.md`.
