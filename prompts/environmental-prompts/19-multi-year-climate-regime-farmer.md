# Prompt: The multi-year-climate-regime farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: catalog-backed multi-year wet/dry/heat/cool regimes and whiplash suppression shifting the season baseline**. The purpose is to find out whether this narrower climate-regime tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/weather.md` — Climate regimes (wet/dry/heat/cool, whiplash).
- `lat.md/catalog-domains.md` — catalog-backed climate domain and loaders.
- `lat.md/information-programs.md` — outlook information and planning.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — advanced-systems tools and schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a regime-aware operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this climate-regime-aware farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads the catalog-backed regime sequence, plans for wet or dry and hot or cool baselines, and accounts for whiplash suppression when choosing crops and planting dates. It does not chase fertility, irrigation hardware, or marketing — the multi-year regime baseline is the whole edge, and unlike a single-season weather audit it tests persistence across years and the sequence generator.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_climate`; does the agent see the current year's regime label and the catalog-backed outlook?
2. **Regime selection** — is the year's regime drawn from a catalog and a coherent sequence rather than a random one-off label?
3. **Persistence** — does the climate state advance across years with wet/dry persistence and whiplash suppression?
4. **Weather application** — does the regime actually shift daily temperature and rainfall through the whole season?
5. **Advanced tools** — are regime controls reachable on the public tool surface for the agent to use?
6. **Planning response** — does the agent's crop and planting choice change with the regime and show up in yield?
7. **Profit** — does a fixed-seed 365-day year make the regime baseline consequential, or is it a cosmetic label?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/weather.ts#climateRegimeForYear`, `src/farmbench/engine/weather.ts#advanceClimateState`, `src/farmbench/engine/weather.ts#createClimateSystem`, `src/farmbench/engine/weather.ts#weatherYear`.
- `src/farmbench/engine/weather.ts#applyClimateRegime`, `src/farmbench/engine/weather.ts#climateRegimeSequence` — does the regime reach daily weather and form a coherent multi-year run?
- `src/farmbench/engine/calibrated-weather.ts#coherentRegimeSequence`, `src/farmbench/engine/calibrated-weather.ts#WET_DRY_MARKOV` — are persistence and whiplash suppression real?
- `src/farmbench/catalog/climate.ts#loadClimateCatalog` — is the regime set genuinely catalog-backed?
- `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` — are regime tools exposed?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do regime, outlook, and regime controls surface with enabling tools before planning?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit individual extreme events, irrigation hardware, or marketing except where a multi-year regime directly changes them. The lens is whether catalog-backed regime baselines and whiplash suppression are live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/multi-year-climate-regime-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/weather.ts#weatherYearFor`, `src/farmbench/engine/weather.ts#assertClimateRegimeShapeMatchesCatalog`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`.
- Relevant changed files: `src/farmbench/engine/weather.ts`, `src/farmbench/engine/calibrated-weather.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe.ts`.
- Resolved since the matching audit: M6 season-shift claim is resolved in the live thermal path; verified-correct regime helpers persist and catalog shape assertion is now callable.
- Remaining high-priority caveat: [High] `weatherYearFor` has no production caller; whiplash still ignores heat/cool and no planning tool exists.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/multi-year-climate-regime-farmer/findings-and-fixes.md`.
