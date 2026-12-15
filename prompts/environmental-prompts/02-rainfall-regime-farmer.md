# Prompt: The rainfall-regime farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: calibrated precipitation structure — the Ames anchor, wet/dry Markov spells, and Gamma rain bands — shapes a whole season's water**. The purpose is to find out whether this rainfall-regime tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/weather.md` — Daily weather, Forecasts, Field weather, and the calibrated-weather references (Ames anchor, wet/dry Markov transitions, precipitation Gamma bands, whiplash suppression).
- `lat.md/crops.md` — Crop development and water-stress response to seasonal rainfall.
- `lat.md/land-water.md` — Drainage and irrigation interaction with the rainfall regime.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — climate and forecast observation tools, schema fallbacks.
- `lat.md/design-decisions.md` — why the precipitation generator is calibrated the way it is.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a rainfall-regime-driven operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this weather-calibrated farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads the forecast regime, compares realized precipitation with the seasonal anchor, tracks wet/dry spell sequencing, and schedules fieldwork and stress management around the rain bands. It does not chase varieties, trade grain, or run livestock — precipitation structure is the whole edge, and it never sets a fertilizer rate or a price.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_climate`, `get_field_status`, forecast reads; does the agent see the expected regime and water baseline?
2. **Regime and forecast read** — wet/dry state, rain bands, and confidence exposed through the forecast tool.
3. **Realized rain versus anchor** — daily precipitation accumulating against the Ames anchor; is a gap actually detectable?
4. **Spell sequencing** — coherent wet and dry runs without day-to-day whiplash; does the Markov structure hold in play?
5. **Fieldwork and stress effects** — rain-driven trafficability and crop water stress change real daily decisions.
6. **Seasonal outcome** — yield and marketing settlement reflect the realized water regime, not just the forecast.
7. **Profit** — does a fixed-seed 365-day year make the calibrated rainfall regime consequential, or is the forecast cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/calibrated-weather.ts#` (`AMES_ANCHOR`, `WET_DRY_MARKOV`, `PRECIPITATION_GAMMA`) — are the anchor, spell chain, and rain bands actually calibrated?
- `src/farmbench/engine/calibrated-weather.ts#` (`coherentRegimeSequence`, `amesPrecipitationAnchorGapMm`, `meteorologicalSeasonForMonth`) — do sequences cohere and is the anchor gap measurable?
- `src/farmbench/engine/weather.ts#` (`dailyWeather`, `weatherForRunDay`, `validateDailyWeather`) — does the simulation really emit the calibrated daily rain?
- `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` — `src/farmbench/engine/forecastWeather.ts` is absent, so is confidence forecasting actually reachable here?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do regime, forecast, and realized precipitation surface with enabling tools before fieldwork is committed?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit fertility programs, irrigation hardware, pest control, or grain marketing except where a rainfall regime directly changes them. The lens is whether calibrated precipitation structure is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/rainfall-regime-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/weather.ts#wetStateForDay`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`, `src/farmbench/engine/weather.ts#weatherYearFor`.
- Relevant changed files: `src/farmbench/engine/weather.ts`, `src/farmbench/engine/calibrated-weather.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/tools/registry/observe.ts`.
- Resolved since the matching audit: M-1 (anchor helpers without callers) is resolved in observation, which now publishes `dailyAnchorGapMm` and `seasonAnchorGapMm`; regime multipliers now condition the wet draw.
- Remaining high-priority caveat: [High] no season-scale regime tool, forecast rows omit band/streak, and the profit lens is a generic soil proxy.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/rainfall-regime-farmer/findings-and-fixes.md`.
