# Prompt: The spatial-convective-rain farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: distance-decayed convective-rain correlation makes neighbouring fields flood or dry together, changing the value of diversification**. The purpose is to find out whether this spatial-rain tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/weather.md` — Field weather (per-field rain, frost, hail, drift).
- `lat.md/spatial-realism.md` — field locations, distance decay, and zone weather.
- `lat.md/precision-agronomy.md` — zone management and variable rate.
- `lat.md/crops.md` — field-level yield response to water.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — spatial observation and field-zone tools, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a spatially diversified operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this spatially diversified farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent maps where each field sits, draws correlated convective storms, reads each cell's weather, and compares a diversified footprint against a concentrated one before settlement. It does not optimize fertilizer rates, trade grain, or run livestock — correlated rain exposure is the whole edge, and it never touches a price.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Field location and zones** — `get_field_status`, field IDs and positions; does the agent see where each field sits?
2. **Correlated storm draw** — convective cells produce distance-decayed rain across nearby fields.
3. **Per-cell weather inputs** — each field consumes its own cell's rain rather than one uniform farm value.
4. **Diversified versus concentrated exposure** — spreading fields changes correlated flood and dry risk at settlement.
5. **Settlement and profit** — does a fixed-seed 365-day year reward spatial diversification, or is correlation cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/calibrated-weather.ts#convectiveRainCorrelation` — is correlation really distance-decayed across fields?
- `src/farmbench/engine/calibrated-weather.ts#SPATIAL_WEATHER_CORRELATION` — is the correlation scale calibrated and reachable?
- `src/farmbench/engine/weather.ts#fieldWeather` — does each field actually receive cell-specific weather?
- `src/farmbench/engine/weather.ts#fieldLocationFromId` — are field IDs mapped to the locations the draw uses?
- `src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs` — do cells feed real per-field simulation inputs?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do field weather and correlation surface with enabling tools before exposure is locked in?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit fertility programs, irrigation hardware, pest control, or grain marketing except where a spatial-rain decision directly changes them. The lens is whether convective-rain correlation is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/spatial-convective-rain-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/calibrated-weather.ts#assertSpatialWeatherCorrelationFloors`, `src/farmbench/engine/weather.ts#weatherYearFor`.
- Relevant changed files: `src/farmbench/engine/calibrated-weather.ts`, `src/farmbench/engine/spatial/weather-field.ts`, `src/farmbench/engine/weather.ts`, `src/farmbench/engine/observe-views.ts`.
- Resolved since the matching audit: correlation floors are now asserted when the climate system is built; former M-4 counterfactual gap is resolved at artifact level.
- Remaining high-priority caveat: [High] grid `cellDelta` still drops distance decay and `standardCellWeatherFor` has no production caller.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/spatial-convective-rain-farmer/findings-and-fixes.md`.
