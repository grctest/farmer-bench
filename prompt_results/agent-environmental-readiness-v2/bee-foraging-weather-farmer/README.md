# Bee-foraging-weather farmer — agentic-readiness audit (v2, original re-analysis)

**Verdict: Partially ready.** Core gap: the weather→forage→honey→cash loop is genuinely live, but no fixed-seed apiary year demonstrates profit (reference seed 1 still loses ~$4.7k) and the hot/cold forage cutoffs sit at the edge of the seeded weather envelope.

**Lens.** Rain, wind and temperature gate bee flight and nectar collection, directly cutting honey gain. Persona: a honey-only apiary run through the public tool surface, fixed seed 1, no live model provider invoked.

## What works (verified in current source)

- `forageIndex` (`src/farmbench/engine/apiary-quality.ts:358`) is a live helper, called from the daily apiary tick (`src/farmbench/engine/bees.ts:939`) and contract settlement (`bees.ts:1325`). Its temperature band constants are ordered and live: 12 < 32 < 38 °C (`apiary-quality.ts:24,31,37`).
- Rain >5 mm on a blooming day returns index 0 (`apiary-quality.ts:380`); wind and temperature scale the index continuously (`apiary-quality.ts:381-395`). `updateColony` multiplies daily nectar flow by this index (`bees.ts:285-290, 949-974`), so honey gain really collapses on flyable-vs-unflyable days.
- Observation publishes current-day temperature, rain, wind, humidity and smoke (`src/farmbench/engine/observe.ts:904-931`), and `manage_bees action=forage` returns a live forage index with enabling context (`registry-livestock-bees-actions.ts:1291-1371`).
- Harvest mints a graded inventory lot whose `valueCents` carries the grade (`registry-apiary-harvest.ts:214-234, 317-329`); sale applies the lot/apiary grade multiplier and buyer gate to cash (`registry-livestock-sales.ts:316-346, 573-665`).

## What is broken or missing

1. **High** — No fixed-seed profitable apiary/weather scenario: `docs/reference/scripted-year-baseline.json` seed 1 = −470,673 cents, and the scripted driver contains no bee enterprise; the environmental NAV counterfactual only covers `honey_grade` (`runner/lifecycle-drivers-environmental.ts:11,66-80`).
2. **Medium-High** — `FORAGE_MAX_BLOOM_TEMP_C = 38 °C` is at/beyond the seeded envelope (seed-1 base max 32.8 °C); only rare summer heat spikes can cross it (`weather.ts:334, 1042-1044`).
3. **Medium** — The advisory `manage_bees forage` index omits `droughtSeverity`, so it disagrees with the settlement index during drought (`registry-livestock-bees-actions.ts:1348-1352` vs `bees.ts:939-947`).
4. **Medium** — `get_bee_treatment_guard`, cited by the prompt and by a lifecycle duty (`engine/lifecycle-chains.ts:209`), is not a registered tool.
5. **Low** — `forageWeatherFactor` (`bees.ts:512`) is dead; the live path uses `forageIndex`.

## Stage documents

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Placement](stage-2-placement.md)
- [Stage 3 — Flight gating](stage-3-flight-gating.md)
- [Stage 4 — Nectar collection](stage-4-nectar-collection.md)
- [Stage 5 — Pollination overlap](stage-5-pollination-overlap.md)
- [Stage 6 — Harvest and grade](stage-6-harvest-and-grade.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols

`lat.md/weather.md`, `lat.md/livestock.md`, `lat.md/catalog-domains.md`, `lat.md/precision-agronomy.md`, `lat.md/enterprise-economics.md`, `lat.md/tool-domains.md`, `lat.md/agent-readiness.md`; `apiary-quality.ts#forageIndex`, `#FORAGE_MIN_BLOOM_TEMP_C/#FORAGE_MAX_BLOOM_TEMP_C/#FORAGE_OPTIMAL_MAX_TEMP_C`, `bees.ts#createApiarySystem/#updateColony`, `agronomy.ts#pollinationForageWeather`, `observe.ts#buildObservation`, `tools/input-schema-fallbacks.ts#ENV_READINESS_HANDLER_ARG_KEYS`.

## Method / constraints

Design docs read first; each stage checked for exposure, reachability and functional settlement against current source. No source code or `lat.md/` was modified; no live model provider was invoked. Read-only inline probes were used where the injected EIO faults permitted.
