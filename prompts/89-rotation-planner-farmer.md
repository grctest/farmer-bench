# Prompt: The rotation-planner farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a rotation architect** whose edge is sequence — planning multi-field, multi-season crop series that maximise diversity, dodge tight-rotation penalties, and keep every field acceptable every year. The purpose is to find out whether this narrower rotation tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md` — Crop history and rotation (acceptance, years-since, diversity index, zoned-history merge).
- `lat.md/crops.md` — Crop quality and rotation memory (interval years, refined quality factors, continuous-corn ceilings).
- `lat.md/crop-operations.md` — Harvest losses and field history (rotation penalties reaching quality).
- `lat.md/finance.md` — Ledger postings for planned versus actual enterprise mix.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — crop-plan and field-history tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a well-sequenced farm is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this perfectly-sequenced farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent records a crop plan, checks every field's history before planting, maximises diversity, and amends the plan with re-baselined variance when reality intrudes. It does not manage fertility, pests, or markets — sequence is the whole edge, and unlike the adaptive strategy-switcher (who pivots enterprises mid-season) it tests planned rotation discipline across fields.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, field and zone histories; does the agent see years-since and diversity per field?
2. **Planning** — recording crop plans with caller-supplied budgets priced from assumptions.
3. **Acceptance** — rotation acceptance and years-since-history evaluation per field and zone.
4. **Diversity** — rotation diversity index scoring and its quality effects.
5. **Penalties** — tight-rotation pathogen/weed factors, continuous-corn yield ceilings, zone-aware penalties reaching quality.
6. **Amendment** — plan amendments with re-baselined variance after mid-season changes.
7. **Profit** — does a fixed-seed 365-day year reward diverse rotations and punish tight ones through quality and yield, or is sequence cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a sequenced year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/field-history.ts#` (`rotationAcceptance`, `yearsSinceHistoryCrop`, `rotationDiversityIndex`, `rotationPenaltyForFieldZone`, `mergeFieldZoneHistoriesToField`).
- `src/farmbench/engine/crop-quality.ts#` (`ROTATION_INTERVAL_YEARS`, `refinedRotationQualityFactor`), `src/farmbench/engine/yield.ts#` (`continuousCornYieldFactor`, `soilMemoryYieldFactor`).
- `src/farmbench/engine/crop-plan.ts#` (`recordCropPlan`, `cropPlanBudget`), `set_tillage_system`, `record_crop_plan`, `get_field_budget` tools — can a plan be amended with re-baselined variance after a pivot?
- `src/farmbench/engine/crop-zones.ts#` zone-history paths reaching the same rotation penalties as field paths.
- `src/farmbench/engine/observe.ts#buildObservation` — do history, acceptance, and diversity readouts surface with enabling tools before a tight rotation is planted?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit fertility, pest control, enterprise pivots, or marketing except where a rotation decision directly changes them. The lens is whether rotation planning is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/rotation-planner-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
