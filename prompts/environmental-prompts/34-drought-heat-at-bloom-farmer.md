# Prompt: The drought-heat-at-bloom farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: dry hot regimes desiccate nectar and extreme heat at anthesis blasts pollination**. The purpose is to find out whether this drought-and-heat stress model works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/weather.md` — Climate regimes and how they shape season-long weather.
- `lat.md/events-markets.md` — Events such as heat waves and drought spells.
- `lat.md/crops.md` — Planting timing and weather losses around flowering.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a drought-and-heat-aware apiary is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this honey-focused apiary and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads the climate regime and heat events, places and feeds hives around drought-desiccated nectar, and accounts for anthesis heat killing pollination on nearby crops. It does not run crops for sale, cattle, poultry, or greenhouses; crop flowering is in scope only where drought or heat changes nectar and pollination outcomes for the bees.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_apiary_quality`, `get_field_status`, observation alerts; can the agent see the climate regime, drought state, and heat forecasts before committing hives?
2. **Regime application** — `applyClimateRegime`; does selecting a dry/hot regime actually change daily weather and nectar availability?
3. **Nectar desiccation** — drought zeroing of nectar/forage; does a dry regime cut honey gain to near zero?
4. **Anthesis heat** — flowering heat factor and heat kill at anthesis; does extreme heat during bloom destroy pollination?
5. **Pollination contracts** — does heat-scaled pollination actually reduce settlement on active contracts?
6. **Harvest and grade** — `manage_bees harvest`, `honeyGrade`, `harvestCapacity`; does drought-depressed nectar change extractable honey and cash?
7. **Profit** — does a fixed-seed 365-day year reward hedging drought and heat and punish ignoring them, or are extreme regimes cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/weather.ts#applyClimateRegime` — do dry/hot regimes actually mutate daily weather and humidity?
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` — is drought zeroing of nectar/forage and anthesis heat kill actually applied?
- `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor` (consumed by `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`) — are the heat response curves live and reaching bloom/pollination?
- `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` — are extreme heat/drought values calibrated and actually used?
- Whether drought desiccation and anthesis heat kill reach apiary honey gain and pollination settlement, not just crop yield.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do drought and heat risks surface with enabling tools before loss?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit irrigation hardware, tillage, crop marketing, or greenhouse systems except where drought or anthesis heat changes nectar and pollination for the bees. The lens is whether drought and bloom-time heat are live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/drought-heat-at-bloom-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/events.ts#HEAT_DOME_REQUIRED_HOT_DAYS`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`.
- Relevant changed files: `src/farmbench/engine/bees.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/engine/observe.ts`.
- Resolved since the matching audit: F34-01 five-day streak is addressed by the heat-threshold split - the flowering kill gate now reads the per-crop `floweringHeatMinimumHotDays()` instead of the dome constant (`HEAT_DOME_REQUIRED_HOT_DAYS = 5` arms the dome only); the hedge lens, regime application, drought→honey path and calibrated extreme gating are all live.
- Remaining high-priority caveat: [High] anthesis heat still never reaches bee pollination, honey or colony health, and the apiary tick's drought severity is a local ladder rather than `droughtSeverityForState`.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/drought-heat-at-bloom-farmer/findings-and-fixes.md`.
