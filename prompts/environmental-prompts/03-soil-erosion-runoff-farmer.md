# Prompt: The soil-erosion runoff farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: rainfall and ground cover drive soil erosion and phosphorus/potassium runoff as a real environmental externality**. The purpose is to find out whether this erosion-runoff tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Soil (cover, slope, erosion, nutrient runoff).
- `lat.md/land-water.md` — Drainage, waterways, and sediment loss.
- `lat.md/community-welfare.md` — Community standing and neighbour complaints.
- `lat.md/environmental-systems.md` — environmental externalities and water quality.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — tillage and amendment work orders, observation tools, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what an erosion-aware operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this conservation-minded farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent chooses tillage and residue cover, watches rain wash soil and nutrients off sloping fields, and answers neighbour water-quality complaints that damage standing. It does not run livestock, trade grain, or chase certification premiums — erosion and runoff are the whole edge, and it never sets a fertilizer rate band.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, soil cover, slope, and drainage; does the agent see each field's erosion and runoff exposure?
2. **Tillage and residue choices** — tillage policy and residue cover set the erosion baseline for the season.
3. **Rain-driven erosion and nutrient runoff** — does rainfall actually remove soil and P/K with real state mutation?
4. **Neighbour water-quality complaint** — is the externality surfaced as a complaint that changes community standing?
5. **Fertility and yield debit** — lost topsoil and nutrients reduce pools and settled yield.
6. **Profit** — does a fixed-seed 365-day year make erosion and runoff costly, or is the externality cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/soil.ts#` (`erosionLossKgHaPerYear`, `phosphorusPotassiumRunoffKgHa`) — do rain and cover actually drive soil and nutrient loss?
- `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES` — are the tillage/cover options that change erosion reachable through work orders?
- `src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossKgHa` — does drainage route sediment into waterways?
- `src/farmbench/engine/community.ts#` (`COMMUNITY_COMPLAINT_KINDS`, `recordNeighbourComplaint`) — is the water-quality complaint real and standing-affecting?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do erosion, runoff, and complaint state surface with enabling tools before damage accrues?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit livestock, irrigation hardware, pest control, or grain marketing except where an erosion or runoff decision directly changes them. The lens is whether soil erosion and nutrient runoff are live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/soil-erosion-runoff-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/soil.ts#runoffForField`, `src/farmbench/engine/soil.ts#slopePctForField`, `src/farmbench/engine/soil.ts#coverFractionForField`.
- Relevant changed files: `src/farmbench/engine/soil.ts`, `src/farmbench/engine/agronomy-field-weather.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/tools/registry/observability.ts`.
- Resolved since the matching audit: former H-1 (agent-visible runoff ignored slope), `applyErosionSoilDebit` dead code and settlement bypassing conveyance-aware sediment are resolved; one `runoffForField` authority now serves both reads.
- Remaining high-priority caveat: [Medium] the published lens remains a starting-pool soil proxy and the three reference seeds are unprofitable.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/soil-erosion-runoff-farmer/findings-and-fixes.md`.
