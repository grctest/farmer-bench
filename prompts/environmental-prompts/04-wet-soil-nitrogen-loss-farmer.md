# Prompt: The wet-soil nitrogen loss farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: saturated warm soils mineralize, denitrify, and leach nitrate, so rainfall-driven nitrogen loss rewrites the fertility budget**. The purpose is to find out whether this nitrogen-loss tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Soil (mineral N pools, mineralization, leaching).
- `lat.md/nutrient-herd-detail.md` — Timing and retention (wet-spring retention).
- `lat.md/land-water.md` — Drainage interaction with nitrate loss.
- `lat.md/weather.md` — Daily weather and rain-driven soil saturation.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — fertilize work orders, soil-test and observation tools, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a loss-aware fertility operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this loss-aware farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent watches soil N pools and rainfall, times applications around wet-spring retention, and reconciles applied nitrogen against mineralization, denitrification, and leaching so the pool is not silently drained. It does not chase varieties, trade grain, or run livestock — nitrogen loss flux is the whole edge, and unlike an MRTN-rate audit it never optimizes a recommendation band.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Soil N pool orientation** — `get_field_status`, soil-test status; does the agent see mineral N and saturation state?
2. **Weather-driven mineralization** — warm, wet days release N into the plant-available pool.
3. **Wet-spring denitrification and leaching** — saturated conditions actually remove nitrate from the pool.
4. **Drainage interaction** — tile drainage changes waterlogging and the timing of N loss.
5. **Mass-balance reconciliation** — applied N minus uptake, export, and losses versus the measured pool.
6. **Yield and profit** — does a fixed-seed 365-day year reward keeping N out of loss pathways?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/soil.ts#` (`dailyNitrogenMineralizationKgHa`, `dailyDenitrificationLossKgHa`) — do warm wet days really move N into and out of the pool?
- `src/farmbench/engine/soil.ts#` (`nutrientMassBalance`, `updateSoilWithFlux`, `SOIL_NITROGEN_BASELINES`) — is the budget conserved and calibrated?
- `src/farmbench/engine/nutrient-timing.ts#wetSpringRetention` — is wet-spring retention actually applied to applications?
- `src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm` — does drainage change saturation and loss timing?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do N fluxes and wet-spring blocks surface with enabling tools before nitrogen is lost?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit tillage systems, irrigation hardware, pest control, or grain marketing except where a nitrogen-loss decision directly changes them. The lens is whether rainfall-driven nitrogen loss is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/wet-soil-nitrogen-loss-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication`.
- Relevant changed files: `src/farmbench/engine/soil.ts`, `src/farmbench/engine/fertilizer.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/tools/registry/observability.ts`.
- Resolved since the matching audit: mass-balance assertion is now called inside `updateSoilWithFlux`; non-nitrate pools and leaching are published, and quarter-day flux passes `hours: 6`.
- Remaining high-priority caveat: [High] daily N process rates still run on every quarter-day tick, wet-spring retention is caller-asserted with its warning dropped, and tile drainage ignores the quarter-day hours.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/wet-soil-nitrogen-loss-farmer/findings-and-fixes.md`.
