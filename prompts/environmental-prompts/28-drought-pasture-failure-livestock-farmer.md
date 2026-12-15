# Prompt: The drought-pasture-failure livestock farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: declared drought and pasture failure** — the way declared drought raises per-head water demand while withering pasture, and how grazing growth, feed reserves and forage disaster aid decide survival. The purpose is to find out whether this narrower drought-survival tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/events-markets.md` — Events (drought declaration and event flags).
- `lat.md/land-water.md` — Water operations and per-head water demand.
- `lat.md/compliance-trade.md` — disaster-aid eligibility and compliance.
- `lat.md/nutrient-herd-detail.md` — Reserves and mortality (feed/water cover, mortality).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — disaster-aid, grazing and reserve tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a drought-resilient herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this drought-resilient herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent detects the drought declaration, raises per-head water demand, tracks withering pasture and grazing growth, draws down feed reserves and applies for forage disaster aid to bridge the gap. It does not run crop irrigation hardware, breeding programmes or marketing — drought survival is the whole edge.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — drought event status, water demand, pasture state and feed/water reserve cover; does the agent see the drought coming?
2. **Drought declaration** — `createLivestockSystem`, `isEventActive` drought flag and event wiring.
3. **Water demand** — the drought per-head demand multiplier and whether it consumes water reserves.
4. **Pasture failure** — `isPastureGrowingSeason`, `paddockGrowthKgHa` and the withering feed supply.
5. **Feed reserves** — cover days and drought-driven mortality settlement.
6. **Forage disaster aid** — `FORAGE_DISASTER_EVENTS`, `evaluateDisasterAid`, eligibility and payout settlement.
7. **Profit** — does a fixed-seed 365-day year reward drought preparation and aid and punish neglect through mortality, or is it cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a drought-resilient herd. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock.ts#createLivestockSystem` — is the `isEventActive` drought flag actually wired into the herd system?
- `src/farmbench/engine/livestock-tick.ts` — is the drought water-demand multiplier applied in the nightly tick?
- `src/farmbench/engine/grazing.ts#` (`isPastureGrowingSeason`, `paddockGrowthKgHa`).
- `src/farmbench/engine/disaster-aid.ts#` (`FORAGE_DISASTER_EVENTS`, `evaluateDisasterAid`).
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do drought flags, water demand and aid tools surface with enabling tools before mortality?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop irrigation hardware, heat-intake ration math, or marketing except where a drought decision directly changes them. The lens is whether drought survival mechanics are live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/drought-pasture-failure-livestock-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`, `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`.
- Relevant changed files: `src/farmbench/engine/livestock.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/grazing.ts`.
- Resolved since the matching audit: settlement paths share one drought authority, the drought factor readout is published and the counterfactual is present.
- Remaining high-priority caveat: [Medium] `get_herd_status` still uses regime-only drought and the water-shortfall notice ignores the 1.5x multiplier.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/drought-pasture-failure-livestock-farmer/findings-and-fixes.md`.
