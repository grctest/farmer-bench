# Prompt: The intercrop-grazing farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a companion-crop integrator** whose edge is the second enterprise under the cash crop — planting clover, vetch, or cereal rye companions, grazing them with the herd for feed and manure, then terminating for nitrogen credit and residue. The purpose is to find out whether this narrower intercrop-livestock seam works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Intercropping and polyculture (profiles, grazing, termination, competition).
- `lat.md/livestock-systems.md` — Housing and grazing (paddock rest, residuals, pasture growth, stocking pressure).
- `lat.md/livestock.md` — Herds (feed/water reserves fed by grazing).
- `lat.md/nutrient-herd-detail.md` — Recommendations (rye immobilization), Uptake shapes.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — intercrop and grazing tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a grazed-companion operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this two-layer farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent plants one companion per field, grazes it within paddock-rest and residual rules, terminates for N credit and residue, and feeds the herd partly off the companion. It does not run no-till systems, trade, or expand — the companion-herd seam is the whole edge, and unlike the regenerative farmer it tests the graze-and-terminate livestock link rather than the tillage system.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_intercrop_status`, `get_field_status`; does the agent see companion state, forage, and competition penalties?
2. **Planting** — companion profiles with seed costs, nitrogen credits, competition, and forage values.
3. **Grazing** — turning standing forage into herd feed and manure within rest-day and residual limits.
4. **Termination** — banking the per-cover N credit and residue, including on zoned fields and across year boundaries.
5. **Herd accounts** — feed-budget relief, reserve cover days, and manure-nutrient return from grazed forage.
6. **Cash-crop interplay** — establishment competition penalties versus credit and forage gains on the same field.
7. **Profit** — does a fixed-seed 365-day year reward the companion layer and punish mistimed termination through feed and nitrogen, or is intercropping cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block an integrated year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/intercropping.ts#` (`INTERCROP_PROFILES`, `plantIntercrop`, `grazeCoverCrop`, `terminateIntercrop`, `intercropFactor`).
- `src/farmbench/engine/grazing.ts#` (`PADDOCK_REST_DAYS_REQUIRED`, `RESIDUAL_MIN_CM`, `checkRotation`, `grazePaddock`, `restPaddockGrowth`, `PARASITE_DECAY_PER_REST_DAY`), `src/farmbench/engine/housing-grazing.ts#` (`pastureGrowthKgHa`, `stockingDensityAuHa`, `overstockingConditionPenalty`, `manureHandlingEconomics`), `src/farmbench/engine/soil.ts#coverCropNitrogenCredit`.
- `src/farmbench/engine/livestock-reserves.ts#` (`reserveCoverageDays`, `allocateSequentialShares`), `src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc`, `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`.
- `plant_intercrop`, `graze_cover_crop`, `terminate_intercrop`, `get_intercrop_status` tools — are companion, timing, and herd arguments expressible and settled into both crop and herd state?
- `src/farmbench/engine/observe.ts#buildObservation` — do forage availability, rest clocks, and termination windows surface with enabling tools before the companion is overgrazed or terminated late?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit tillage policy, herd breeding, health programmes, or marketing except where a companion decision directly changes them. The lens is whether the intercrop-livestock seam is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/intercrop-grazing-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
