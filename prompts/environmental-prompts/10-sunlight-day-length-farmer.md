# Prompt: The sunlight-day-length farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: solar radiation and day length as the pacemakers of the season — day length, GDD, photoperiod and vernalization deciding whether light and thermal time actually pace crop development**. The purpose is to find out whether this narrower light-and-thermal-time tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Crop development (GDD, vernalization, photoperiod).
- `lat.md/weather.md` — Daily weather (solar radiation, temperature).
- `lat.md/season-workflows.md` — phase clock, stand development, work orders.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — observation tools and schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a light-paced development operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this light-paced farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads daily solar radiation and day length, accumulates GDD against crop base temperatures, verifies vernalization and photoperiod gates before flowering, and plants so sensitive stages land in favourable light. It does not chase fertility, pest control, or grain marketing — light and thermal time are the whole edge, and unlike broader weather audits it never treats temperature alone as the sole driver of development.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_climate`; does the agent see latitude/day length, daily solar radiation, GDD progress, and per-crop base temperatures?
2. **Planting for thermal time** — are planting work orders settled into stands whose development accumulates GDD from the correct sowing date?
3. **GDD accumulation** — does each day add heat units from actual daily temperature, with the right base and upper cutoff, rather than a flat calendar advance?
4. **Vernalization** — do winter/requirement crops accumulate vernalization days and gate stem extension until satisfied?
5. **Photoperiod** — does day length actually accelerate or delay flowering stage transitions for sensitive crops?
6. **Development pacing** — do GDD-driven stage transitions change quality/pest/harvest timing instead of being cosmetic labels?
7. **Profit** — does a fixed-seed 365-day year reward synchronising sensitive stages with light and thermal time through yield, or is day length cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/agronomy.ts#dayLengthHours`, `src/farmbench/engine/agronomy.ts#quarterlyCropGdd`, `src/farmbench/engine/agronomy.ts#createAgronomySystem`.
- `src/farmbench/engine/phenology.ts#gddForDay`, `src/farmbench/engine/phenology.ts#stageForGdd`.
- `src/farmbench/engine/phenology.ts#photoperiodFactor`, `src/farmbench/engine/phenology.ts#vernalizationProgress`.
- `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR` — is day length and solar radiation anchored to a real location?
- `src/farmbench/engine/weather.ts#DailyWeather` — does the daily record carry the solar radiation and temperature that GDD consumes?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do GDD, stage, and light inputs surface with enabling tools before planting is committed?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit fertility programs, irrigation hardware, pest control, or marketing except where the light/thermal-time calendar directly changes them. The lens is whether light and thermal time genuinely pace development and are consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/sunlight-day-length-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/phenology.ts#solarGddModifier`, `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `src/farmbench/engine/phenology.ts#stageForStandGdd`.
- Relevant changed files: `src/farmbench/engine/phenology.ts`, `src/farmbench/engine/weather.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/observe-views.ts`.
- Resolved since the matching audit: S-01 is partly resolved: `solarGddModifier` is now called in the live degree-day path; cumulative chill and field-status vernalization fields remain live.
- Remaining high-priority caveat: [Critical] a light-sensitive crop still cannot mature in-year on seed 1 and no light-driven counterfactual exists.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/sunlight-day-length-farmer/findings-and-fixes.md`.
