# Prompt: The nutrient-sufficiency uptake farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: stage-shaped uptake and sufficiency convert soil N/P/K and pH into yield — the physiological "effect of nutrients on crops" rather than MRTN rate math**. The purpose is to find out whether this nutrient-physiology tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Nutrients and fertilizer (sufficiency, pH quality).
- `lat.md/nutrient-herd-detail.md` — Uptake shapes (beta curves over thermal time).
- `lat.md/precision-agronomy.md` — Variable rate (P and lime prescriptions).
- `lat.md/enterprise-economics.md` — input cost and yield return from nutrient status.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — fertilize work orders and observation tools, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a sufficiency-driven operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this physiology-aware farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads soil N/P/K and pH, converts products to nutrient units, follows stage-shaped uptake over thermal time, and keeps sufficiency in range so growth is not capped. It does not optimize MRTN recommendation bands, trade grain, or run livestock — nutrient physiology is the whole edge, and it never touches a price.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Pool and pH orientation** — `get_field_status`, soil-test status; does the agent see N/P/K pools and pH before deciding?
2. **Product-to-nutrient conversion** — fertilizer products convert into real nutrient units added to the soil.
3. **Beta-shaped uptake over thermal time** — stage-shaped demand curves actually draw from the pools.
4. **Sufficiency and pH limits on growth** — suboptimal pools or pH really reduce growth and yield.
5. **Harvest export and profit** — does a fixed-seed 365-day year make nutrient physiology consequential?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/soil.ts#` (`nutrientSufficiency`, `phQualityFactor`, `applyNutrients`) — do pools and pH really gate growth?
- `src/farmbench/engine/nutrient-demand.ts#` (`cropUptakeShapes`, `cumulativeBetaUptake`) — is uptake stage-shaped over thermal time?
- `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` — is uptake applied to real pools and growth?
- `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` — does product conversion actually feed the pool?
- `src/farmbench/engine/yield.ts#yieldPotential` — does sufficiency actually cap yield at settlement?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sufficiency, pH, and uptake state surface with enabling tools before nutrients limit yield?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit MRTN rate recommendations, irrigation hardware, pest control, or grain marketing except where a nutrient-sufficiency decision directly changes them. The lens is whether nutrient uptake physiology is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/nutrient-sufficiency-uptake-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`.
- Relevant changed files: `src/farmbench/engine/fertilizer.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/crop-nutrients.ts`, `src/farmbench/tools/registry/observability.ts`.
- Resolved since the matching audit: old H-1 (uptake hidden), M-2 (pH live only) and M-3 (no physiology proof) are resolved: uptake profile with `phQuality` is published and a paired lens exists.
- Remaining high-priority caveat: [Medium-High] urea rain-before-incorporation is unreachable at completion (`rainMmBeforeIncorporation: 0`) and the cell uptake path still credits OM mineralization without a pool debit.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/nutrient-sufficiency-uptake-farmer/findings-and-fixes.md`.
