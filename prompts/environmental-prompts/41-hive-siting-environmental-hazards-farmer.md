# Prompt: The hive-siting-environmental-hazards farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: stock routes, water points, and sprayer traffic make some apiary sites lethal, and siting scores plus drift exposure decide relocation**. The purpose is to find out whether this hive-siting hazard model works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/community-welfare.md` — Community standing and sensitive neighbours near a site.
- `lat.md/weather.md` — Field weather and drift conditions.
- `lat.md/compliance-trade.md` — Spray constraints and setback rules around sensitive sites.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what hazard-aware hive siting is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this honey-focused apiary and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent scores candidate hive sites against stock routes, water points, sprayer traffic, and sensitive neighbours, then places or relocates hives to minimize drift and lethal hazards. It does not run crops for sale, cattle, poultry, or greenhouses; siting hazards are in scope only through their effect on bee survival and honey output.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_apiary_quality`, `get_field_status`, observation alerts; can the agent see candidate site scores, nearby hazards, and sensitive neighbours?
2. **Siting score** — `assessHiveSiting`, `SITING_STOCK_HAZARD`, `SITING_SPRAYER_ROUTE`; are stock and sprayer penalties real and visible?
3. **Water and neighbours** — `nearestSensitiveNeighbour`; does proximity to water points or sensitive neighbours change site risk?
4. **Placement and relocation** — `manage_bees place`, `reposition`, `hiveMoveStress`; can the agent move hives to a safer site, and at what cost?
5. **Drift exposure** — `driftDepositionFactor` and `createApiarySystem` spray drift; does drift actually poison colonies at a bad site?
6. **Honey impact** — do lethal siting hazards reduce colony strength, honey gain, and saleable honey?
7. **Profit** — does a fixed-seed 365-day year reward careful, hazard-aware siting and punish lethal sites, or are siting scores cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/apiary-quality.ts#assessHiveSiting`, `#SITING_STOCK_HAZARD`, `#SITING_SPRAYER_ROUTE` — are the stock-route and sprayer-route penalties computed and calibrated?
- `src/farmbench/engine/bees.ts#createApiarySystem` — is spray drift exposure applied to colonies based on the chosen site?
- `src/farmbench/engine/weather.ts#driftDepositionFactor` — does drift deposition actually vary with site and weather conditions?
- `src/farmbench/engine/community.ts#nearestSensitiveNeighbour` — does the sensitive-neighbour result affect siting scores or standing?
- Whether a water-point hazard is represented at all, or only stock and sprayer routes are scored.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do siting hazards and drift risks surface with enabling tools before hives are placed?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit the full sprayer, livestock, or water-infrastructure tech trees except where they create a hazard at an apiary site. The lens is whether hive-siting environmental hazards are live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/hive-siting-environmental-hazards-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/water-rights.ts#MAX_FIELD_SETBACK_M`, `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`, `src/farmbench/engine/community.ts#WATER_SETBACK_MIN_DISTANCE_M`, `src/farmbench/engine/community.ts#waterSetbackGate`.
- Relevant changed files: `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/bees.ts`.
- Resolved since the matching audit: water-point hazard, site-dependent drift and hazard clearing on reposition are resolved.
- Remaining high-priority caveat: [High] no 365-day siting profit lens exists and `manage_bees place` still leaves a stale `siteKind`.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/hive-siting-environmental-hazards-farmer/findings-and-fixes.md`.
