# Prompt: The mite-seasonality farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: Varroa pressure should track warm brood-rearing months, and the audit asks whether mite growth is seasonal or a flat constant year-round**. The purpose is to find out whether this mite-seasonality model works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md` — Apiary Varroa, treatments, and treatment guards.
- `lat.md/precision-agronomy.md` — Pest pressure and treatment timing.
- `lat.md/weather.md` — Seasonal temperature and brood-rearing conditions.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what seasonally-aware Varroa management is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this honey-focused apiary and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent monitors mite levels, times treatments to warm brood-rearing months, respects efficacy and withdrawal windows, and avoids forced treatments that condemn honey lots or damage standing. It does not run crops for sale, cattle, poultry, or greenhouses; Varroa dynamics are the whole edge.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_bee_treatment_guard`, `get_apiary_quality`, observation alerts; can the agent see mite load, season, and treatment windows?
2. **Mite growth** — does mite pressure rise in warm brood months and stall in cold months, or is it a flat constant daily rate?
3. **Treatment** — `manage_bees treat`, treatment efficacy and withdrawal days; does treatment actually reduce mites and impose a withdrawal period?
4. **Forced treatment** — `forcedTreatmentCondemnsLot`, `forcedTreatmentStandingHit`; does treating with honey on the hive really condemn lots and dock standing?
5. **Colony impact** — do uncontrolled mites weaken colonies, reduce honey gain, and raise winter loss?
6. **Sale** — does a condemned lot actually block sale, and does clean honey settle to cash?
7. **Profit** — does a fixed-seed 365-day year reward seasonal mite timing and punish neglect or mistimed treatment, or are mites cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/bees.ts#updateColony` — does mite growth vary with warm brood-rearing months, or is it a constant `daily_mite_growth` with no seasonal term?
- `src/farmbench/engine/bees.ts#createApiarySystem` — are treatment efficacy and withdrawal windows actually applied to mite levels and honey lots?
- `src/farmbench/catalog/data/apiary/apiary.json` mite fields (`starting_mite_level`, `daily_mite_growth`, `mite_immediate_efficacy`, `mite_cumulative_efficacy`, `mite_treatment_days`, `mite_post_treatment_withdrawal_days`) — are they live and calibrated?
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat` — is the treat action routed and functional, and does the guard gate it?
- `src/farmbench/engine/operational-rule-helpers.ts#forcedTreatmentCondemnsLot`, `#forcedTreatmentStandingHit` — do forced treatments really condemn lots and dock standing?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do mite load, seasonality, and treatment windows surface with enabling tools before damage?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop pest control, cattle, poultry, or greenhouse tech trees except where they touch bee health or residue. The lens is whether Varroa seasonality and treatment are live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/mite-seasonality-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`.
- Relevant changed files: `src/farmbench/engine/bees.ts`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/engine/calibrated-livestock.ts`, `src/farmbench/engine/observe-alerts.ts`.
- Resolved since the matching audit: the profitable seasonal-treatment lens, withdrawal guard, seasonal mite gain and the `get_bee_treatment_guard` read are resolved.
- Remaining high-priority caveat: [Medium] treatment growth is still added on top of the knockdown, `predictedThresholdDay` is still null, and the mite alert threshold is season-insensitive.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/mite-seasonality-farmer/findings-and-fixes.md`.
