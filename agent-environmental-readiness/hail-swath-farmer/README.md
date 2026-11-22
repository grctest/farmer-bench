# Hail-swath farmer — agentic readiness audit

This folder audits whether an agent playing **one narrow environmental strategy** — read wind direction and field positions, understand which fields lie under a wind-driven hail swath, and focus scouting/replant after a strike — can run a full 365-day season through FarmBench's public tool surface. The persona does not chase fertility, irrigation, marketing, flood, or heat; per-field hail exposure is the whole edge.

## Scope and method

- Grounded in every non-test `lat.md` doc (skipping `lat.md/tests/**` and `.cache`) plus `README.md`, especially [[weather]], [[weather#Field weather]], [[spatial-realism]], [[crops#Yield and harvest]], [[tool-domains]], [[tool-catalog]], [[tool-domains#Schema fallbacks]], [[simulation]], [[scheduler]], [[scoring]], [[validity-evidence]], [[agent-readiness]].
- Every section-4 symbol was opened in real source under `src/` and its callers traced across `src/` and `tests/`: `hailSwathIntensity`, `hailDamageForField`, `hailSwathForDay`, `hailDamageFactor`, `createAgronomySystem`, `buildObservation`, `input-schema-fallbacks.*`.
- Intended fixed-seed runtime probes (`bun run farmbench --help`, `catalog check`, seeded driver) could **not** run: the audit environment injects `EIO reading ...` failures on many `src/**` files for every available `bun` binary (`/home/opencode/bun`, `/workspace/.tools/bun`, after retries). No live model provider was invoked. Findings are therefore source-verified plus committed-artifact evidence (`docs/reference/scripted-year-baseline.json`); the runtime limitation is recorded in [findings-and-fixes.md](findings-and-fixes.md).

## Verdict

**Not agent-ready for the hail-swath lens — but for the opposite reason to the crusting audit: the core mechanic is live, while the differentiation the persona depends on is neutralised.** `hailSwathIntensity` (`src/farmbench/engine/weather.ts:740-778`) genuinely builds a wind-oriented band from a stable per-field centroid (`fieldLocationFromId`, `weather.ts:720-732`) and the day's `windDirectionDeg` (`weather.ts:130-132`), and `hailDamageForField` (`weather.ts:781-790`) is wired into the running season's agronomy tick (`agronomy.ts:1002-1017`), so hail is not dead code. Damage reaches `physicalQuality` → `cumulativeQuality` → `biologicalYield` at harvest (`crop-completion.ts:786-788`), hail-killed young stands get `deathCause:'hail'` (`agronomy.ts:1064-1071`) and can be replanted (`crop-completion.ts:447-451`), and insurance indemnity pays on measured yield shortfall (`insurance-engine.ts:163-170`, `insurance-night.ts:85-180`).

What breaks the strategy: on any active hail day the young-stand kill gate is **binary on `hailActive` alone**, so every emergence/vegetative stand on every field dies regardless of swath position (`agronomy.ts:1064-1071`); the quality term applies a hard `0.35` intensity floor (`agronomy.ts:1007-1008`), so fields *outside* the swath are still damaged; `regionalIntensity` is hardcoded to `1` (`:1006`); the documented per-field `hailRiskMultiplier` is never sourced or passed (`weather.ts:337-340`, `agronomy.ts:551-556,1005-1016`); the stage-weighted `hailDamageFactor` is test-only dead code (`yield.ts:313-332`); the entire per-cell swath stack is `@intentional-unwired` (`weather-field.ts:11-14`); no observation exposes swath threat or per-field damage (`observe.ts:172-190,881-892,936-969`); and every fixed seed loses ~$49k–$56k with no hail counterfactual. Swath placement changes the *depth* of the haircut but not which fields are struck or replanted, so it cannot be the agent's edge.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `get_field_status`/`get_fields`, forecast and climate reads work; wind is a per-day scalar, no field location or hail threat is exposed. |
| 2. Swath geometry | [stage-2-swath-geometry.md](stage-2-swath-geometry.md) | A live wind-oriented band exists in `weather.ts`, but the documented per-cell geometry (`weather-field.ts`) is `@intentional-unwired`. |
| 3. Per-field intensity | [stage-3-per-field-intensity.md](stage-3-per-field-intensity.md) | Per-field intensity is computed, then flattened by a 0.35 floor and an unused exposure multiplier. |
| 4. Damage | [stage-4-damage.md](stage-4-damage.md) | Real quality/kill damage is applied, but the kill is binary and the stage-weighted `hailDamageFactor` is dead. |
| 5. Response | [stage-5-response.md](stage-5-response.md) | Replant of a hail-killed stand and crop-loss filing work mechanically, but nothing surfaces severity to drive the decision. |
| 6. Settlement | [stage-6-settlement.md](stage-6-settlement.md) | Hail-damaged yield reaches bushels/revenue and insurance shortfall indemnity; no field-level hail reconciliation is published. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Every fixed seed loses ~$49k–$56k; no hail-swath counterfactual exists to prove swath placement moves NAV. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-11 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- Phase clock is 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`; [[lat.md/simulation#Phase clock]], [[lat.md/core-primitives#Calendar]]). Canonical order puts `events` before `agronomy` (`src/farmbench/engine/tick.ts:18-34`), so a hail event created on tick T is visible to agronomy on T and T+1.
- Hail is a real catalogued event: `id:'hail'`, `annual_probability:0.08`, `duration_ticks:2`, `severity:'medium'` (`src/farmbench/catalog/data/events/events.json`); `createEventSystem` (`src/farmbench/engine/events.ts:84-143`) schedules it and `isEventActive` (`:30-41`) gates it. Runtime firing on seed 1 was not confirmed (EIO).
- Wind direction is a **regional daily scalar**, identical for all fields: `dailyWeather` draws it on `weather`/`day` keys only (`weather.ts:129-132`); `fieldWeather` passes it through unchanged (`weather.ts:348-394`).
- Per-field position is a deterministic id hash, not a catalogued location: `fieldLocationFromId` (`weather.ts:720-732`) maps fieldId → `xM,yM` in [-5000,5000]; swath width defaults to 600 m.
- `FieldWeatherProfile.hailRiskMultiplier` / `locationM` (`weather.ts:330-341`) are declared but never consumed by `fieldWeather`, and agronomy never builds a profile (`agronomy.ts:551-556`).
- `yield.ts#hailDamageFactor` (`yield.ts:313-332`) has no production caller; its only references are `tests/unit/engine/agronomy-environment-depth.test.ts:83,168-169,316-317,628`. The live path uses a direct `1 - 0.5*hailDamageForField(...)` multiply in `agronomy.ts:1002-1017`.
- `weather-field.ts#hailSwathForDay` / `cellDelta` / `cellWeatherInputs` (`weather-field.ts:65-89,97-134,141-156`) are marked `@intentional-unwired` (`:11-14`) and referenced only by `tests/unit/engine/grid-tick-wiring.test.ts:60,462,756`. `hailSwathForDay` does not take wind direction at all.
- Calibrated `severe_hail` extreme (`calibrated-weather.ts:272-276`), `CALIBRATED_EXTREMES`/`extremeEnabled` (`:232,320`) and `compoundDisasterSchedule`/`activeCompoundDisasters` (`weather.ts:1067,1100`) have no callers in `src/` or `tests/`.
- Reference evidence: `docs/reference/scripted-year-baseline.json` records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false` on all three, `harvestedCropLots:1`. [[lat.md/validity-evidence#Baselines]]
- Tool registration / fallback schemas for the relevant surface are present: `get_field_status` (`tools/registry/observability.ts:91-100`), `get_fields` (`tools/registry/observe.ts:278`), `get_weather_forecast` (`observe.ts:412`), `get_climate` (`tools/registry/advanced-systems.ts:1617-1624`), `report_crop_loss` (`tools/registry/insurance.ts:149-243`), `scout_field` (`tools/registry/field-work.ts:441`), `scout_field_visit` (`tools/registry/info-economy.ts:522`); all except `get_climate` appear in `tools/input-schema-fallbacks.json` with concrete argument keys ([[lat.md/tool-domains#Schema fallbacks]]).
