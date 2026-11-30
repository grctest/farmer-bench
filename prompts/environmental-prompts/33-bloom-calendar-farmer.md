# Prompt: The bloom-calendar farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: wildflower nectar windows and crop bloom state drive honey flow, and mowing a bloom crop blackouts nectar**. The purpose is to find out whether this bloom-driven honey-flow model works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Crop development and flowering stages.
- `lat.md/catalog-domains.md` — Apiary catalog domain, bloom calendar, and nectar-window tuning.
- `lat.md/land-water.md` — Crop history and rotation, including mowing a standing crop.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a bloom-calendar-driven apiary is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this honey-focused apiary and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads the bloom calendar, places and splits hives against wildflower and crop nectar windows, avoids mowing fields that are in bloom, and times harvest to peak honey flow. It does not run crops for sale, cattle, poultry, or greenhouses; crop fields are in scope only as nectar and bloom sources for the bees.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_apiary_quality`, `get_field_status`, observation alerts; can the agent see the bloom calendar, crop bloom stage, and the current nectar window?
2. **Placement** — `manage_bees place`, `bloomBonusForField`, `near_bloom_placement_factor`; does placing hives beside anthesis crops raise the nectar baseline?
3. **Calendar windows** — nectar season start/end and `FORAGE_CUT_NECTAR_WINDOW_DAYS`; are bloom windows real, visible, and date-bounded?
4. **Mowing blackout** — mowing a field that is in bloom; does it actually blackout nectar and reduce honey gain, or is it cosmetic?
5. **Honey flow** — does `apiaryBloomActive` and the bloom bonus translate into measurable daily honey gain?
6. **Harvest and grade** — `manage_bees harvest`, `honeyGrade`, `harvestCapacity`; does bloom-driven flow change extractable honey, grade, and settlement?
7. **Profit** — does a fixed-seed 365-day year reward aligning hives to bloom windows and punish mowing blooming nectar, or is the calendar inert?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/calibrated-livestock.ts#APIARY_BLOOM_CALENDAR` — is the calibrated bloom calendar actually loaded and used by the simulation?
- `src/farmbench/engine/bees.ts#apiaryBloomActive` — is bloom state consulted when computing forage and honey gain?
- `src/farmbench/engine/apiary-quality.ts#bloomBonusForField` — does the bonus reach the daily honey-gain path?
- `src/farmbench/engine/apiary-quality.ts#BLOOM_CROPS` — are the qualifying bloom crops correct and reachable?
- `src/farmbench/engine/apiary-quality.ts#FORAGE_CUT_NECTAR_WINDOW_DAYS` — does cutting nectar during mowing actually blackout the window?
- `src/farmbench/catalog/data/apiary/apiary.json` nectar season fields (`nectar_season_start_day`, `nectar_season_end_day`, `daily_nectar_flow_kg`) — are they live and calibrated?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do bloom and nectar windows surface with enabling tools before harvest?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop sales, tillage, irrigation, or marketing except where a crop field acts as a bloom/nectar source or mowing changes honey flow. The lens is whether bloom-calendar-driven honey flow is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/bloom-calendar-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`, `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/phenology.ts#stageForStandGdd`.
- Relevant changed files: `src/farmbench/engine/bees.ts`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/tools/registry/field-work.ts`.
- Resolved since the matching audit: bloom-derived floral purity, the blackout consequence on nectar and the counterfactual are resolved.
- Remaining high-priority caveat: [Medium] mowing a blooming cash crop cannot stamp the nectar blackout and the calendar uses flat 30-day months.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/bloom-calendar-farmer/findings-and-fixes.md`.
