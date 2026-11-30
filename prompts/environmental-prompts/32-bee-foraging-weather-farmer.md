# Prompt: The bee-foraging-weather farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: rain, wind and temperature gate bee flight and nectar collection, directly cutting honey gain**. The purpose is to find out whether this weather-gated foraging model works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/weather.md` — Daily weather, work windows, and climate regimes as flight gates.
- `lat.md/livestock.md` — Apiary foraging, nectar collection, and honey gain.
- `lat.md/catalog-domains.md` — Apiary catalog domain and foraging tuning constants.
- `lat.md/precision-agronomy.md` — Pest pressure and spray timing around bloom.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a weather-aware foraging apiary is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this honey-focused apiary and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent establishes and places hives, watches daily temperature, rain, and wind, times colony work and harvest around flyable days, and feeds colonies when weather blocks nectar flow. It does not run crops for sale, cattle, poultry, or greenhouses; pollination contracts are in scope only where a crop field is required by the mechanic.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_apiary_quality`, `get_bee_treatment_guard`, observation alerts; can the agent see temperature, rain, wind, and the current forage index at each hive?
2. **Placement** — `manage_bees place`, `assessHiveSiting`, `geographyForageFactor`, `bloomBonusForField`; do siting and nearby bloom set the weather-exposed nectar baseline?
3. **Flight gating** — `forageIndex` and the min/max/optimal temperature bands plus rain and wind suppression; are flyable and non-flyable days actually distinguished?
4. **Nectar collection** — does daily honey gain rise on optimal days and fall to zero on cold, hot, wet, or windy days, or is it a flat constant?
5. **Pollination overlap** — `pollinationForageWeather`; does bad forage weather reduce pollination efficacy on active contracts?
6. **Harvest and grade** — `manage_bees harvest`, `honeyGrade`, `harvestCapacity`; does weather-depressed nectar actually reduce extractable honey, grade, and settlement to cash?
7. **Profit** — does a fixed-seed 365-day year reward placing hives and timing harvest to flyable weather and punish ignoring rain and wind, or is weather purely cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/apiary-quality.ts#forageIndex` — is the forage index actually consulted by the daily simulation?
- `src/farmbench/engine/apiary-quality.ts#FORAGE_MIN_BLOOM_TEMP_C`, `#FORAGE_MAX_BLOOM_TEMP_C`, `#FORAGE_OPTIMAL_MAX_TEMP_C` — are the temperature bands live, ordered, and calibrated rather than dead constants?
- `src/farmbench/engine/bees.ts#createApiarySystem`, `#updateColony` — is the weather signal wired into the per-day honey-gain mutation?
- `src/farmbench/engine/bees.ts#forageWeatherFactor` — does the factor actually suppress nectar on rain, wind, and out-of-band temperature days?
- `src/farmbench/engine/agronomy.ts#pollinationForageWeather` — is forage weather applied to pollination efficacy, and does it reach settlement?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do weather and forage constraints surface with enabling tools before honey is lost?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop agronomy, cattle, poultry, greenhouse, or marketing except where a pollination contract needs a crop field or weather changes honey gain. The lens is whether weather-gated bee foraging is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/bee-foraging-weather-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`.
- Relevant changed files: `src/farmbench/engine/bees.ts`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/engine/agronomy-field-weather.ts`, `src/farmbench/engine/observe-alerts.ts`.
- Resolved since the matching audit: the foraging counterfactual and the live `canonicalPollinationFactor` path are present.
- Remaining high-priority caveat: [Medium] prompt-cited `pollinationForageWeather` is still a dead helper and honey grade is not weather-driven.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/bee-foraging-weather-farmer/findings-and-fixes.md`.
