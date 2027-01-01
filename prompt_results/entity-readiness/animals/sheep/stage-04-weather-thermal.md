# Stage 04 — Weather and thermal conditions: good and bad

Evidence class: `source-verified` (2026-12-28). Verdict: **Partially functional** — the thermal/flystrike model is live, but the sheep heat-window advisory is absent (SH-03).

## What is expected

Daily temperature and humidity drive `heatIntakeFactor`; a hot humid spell with a full fleece raises intake loss and flystrike risk. `shearReliefActive` provides relief; `buildObservation` should warn the agent a heat window is coming so it can shear or shade.

## Evidence matrix

| Gate | Observation | Source symbol | Evidence |
|---|---|---|---|
| Exposed | Weather read tools (`get_weather` etc.) and the live tick use the seeded weather authority | `weatherForRunDay`, `dailyWeather` | source-verified |
| Exposed | `manage_livestock action=shelter` (shelterKind), `microclimate`, `fly_control` | `MANAGE_LIVESTOCK_ACTIONS`; `registry-livestock-parasites.ts:251` | source-verified |
| Reachable | `heatIntakeFactor` and `heatFactorForHerd` accept tMaxC, relativeHumidityPct, densityRatio, waterAvailable, shelterKind, shorn | `livestock-ration.ts:936`; `livestock-husbandry.ts:225` | source-verified |
| Executed | `advanceHerdForTick` → `herdDiscipline` calls `heatFactorForHerd` with `shorn: herd.speciesId === 'sheep' && shearReliefActive(herd, clockOrdinal)` | `livestock-husbandry.ts:228–236` | source-verified |
| Executed | Heat factor is folded into `gainMultiplier`/`yieldMultiplier` (production and growth), not text | `livestock-husbandry.ts` quiet/notes path | source-verified |
| Executed | Flystrike season (`isFlySeason(tMaxC)`) forces the sheep husbandry path even with no opt-in seam | `livestock-husbandry.ts:243–247` | source-verified |
| Executed | `flyControlFresh` (a `fly_control` window) and `shorn` reduce flystrike/stress; unshorn + no fly control = highest pressure | `livestock-husbandry.ts` ~828–900 | source-verified |
| Effective | `shearReliefActive` reads `herd.care.lastShearYearIndex/lastShearDay`, 120-day `SHEAR_RELIEF_DAYS` window; shearing writes it via `recordCareTask` | `livestock-husbandry.ts:1863`; `care.ts:571` | source-verified |
| Effective | Water freeze (`waterFreezeFraction`) and heat combine with water shortfall in `conditionDrift`/`dailyMortality` | `livestock-reserves.ts` | source-verified |
| Observable | Observation publishes herd `heatDanger`, `thermalThreshold`, `welfare.band`, `wool.daysSinceShear` and `wool.clipTakenThisYear` | `observe-views.ts:6223`; `observe-alerts.ts:5291` | source-verified |
| Observable | **Gap:** no sheep forward heat-window alert; only layers, feedlot, and broilers get one | `observe-alerts.ts` heat-window loop ~2018–2071 / ~3519–3571 | source-verified (SH-03) |
| Settled | Heat-condition loss flows into production/condition/mortality and hence livestock book value and `scoreFarmRun` | `livestock-tick.ts` finalize | source-verified |
| Repeatable | Seasonal cycle is deterministic from the seeded weather stream per crop year | `weatherForRunDay` | source-verified |

## Good versus bad conditions (source)

- **Good:** moderate, dry weather (no heat factor), shorn within 120 days, a fresh `fly_control` window, steady water (catalog 5 L/head/day), adequate hay.
- **Bad:** hot humid spell (≥32 °C) with a full fleece and no shelter → intake/gain/yield multiplier falls, condition drifts, heat mortality band can bite; flystrike pressure is highest in `SHEAR_HEAT_RELIEF_MONTHS` when `shorn` is false and `flyControlFresh` is false; drought empties the hay/water reserve budget.

## Trace gap

`buildObservation` → `domainObservationAlerts` iterates herds and emits `herd:heat_window:*` only for `layer`, `feedlot` and (separately) broilers. A sheep flock gets no `herd:heat_window:<id>:<day>` alert, so the agent must call the weather tool itself before it shears or shades. This is the one advertised capability missing from this stage.

## Findings

- **SH-03 (Medium):** add a sheep branch to the heat-window loop in `observe-alerts.ts` using the same seeded forecast and a `shear_wool` / `manage_livestock action=shelter` enabling hint.

## Required verification

A fixed-seed probe with a forecast ≥32 °C should show (a) an unshorn sheep herd's intake multiplier < 1, (b) a shorn herd's multiplier closer to 1, and (c) after the SH-03 fix, a sheep heat-window alert naming `shear_wool`.

## Post-remediation status (2026-12-30)

SH-03 is implemented and verified in `tests/unit/entity-readiness/animals-sheep.test.ts`. `domainObservationAlerts`/`environmentalReadinessAlerts` now emit a sheep `herd:heat_window:<herdId>:<day>` alert at the tick's 28 °C intake onset; the unshorn branch names `shear_wool` in both message and `enablingTool`, and the shorn branch names `manage_livestock action:shelter`. Verdict for this stage: **Fully functional (technical support)**.
