# Findings and fixes — seedbed and plant-population farmer (v3)

## Ranking

| ID | Severity | Status | Finding |
|---|---|---|---|
| SB-09 | Critical | still-open | No fixed-seed season clears fixed costs; seed 1 baseline −$56,345.94. |
| SB-01 | High | NEW | Order-time cold-seedbed warning; settlement silently zeroes `seedQuality` and yield. |
| SB-02 | High | NEW | Both crusting helpers are dead; heavy rain never thins an emerged stand. |
| SB-03 | High | NEW | `replantTriggered` dead; thin stands never flagged. |
| SB-04 | High | NEW | Establishment inputs, factors, and stand outcomes are not exposed by any tool. |
| SB-05 | Medium-High | NEW | Frost override writes an unread flag; `failedStandRisk` never rolled. |
| SB-08 | Medium | NEW | Frost gate limited to five crops; `forecastMinC` caller-supplied. |
| SB-06 | Medium | NEW | Downforce effect bounded to −5..−15% and band undocumented. |
| SB-07 | Medium | NEW | Seed-population catalog bands are validation-only; no guide tool. |
| SB-10 | Info (n-a) | NEW | Verified working behaviours (no fix). |

There is no v1/v2 `seedbed-plant-population-farmer` folder, so there are no prior scenario findings to re-status. Post-v2 remediation items were checked directly: the work-order bind-or-queue/seed-consumption fix is present (`registry-work-order-planting.ts:727-774`, `registry-work-orders.ts:1376-1455`), and the remaining external-data gaps still stand (`lat.md/agent-readiness#Final remediation pass`). None of the seeded establishment gaps below are closed.

---

## SB-09 — No profitable season at any establishment quality (Critical, still-open)

**Evidence.** `docs/reference/scripted-year-baseline.json`: seed 1 opening 26,586,000c → terminal 20,951,406c = **−5,634,594c**; seeds 2/3 also negative. `README.md:3-7` and `lat.md/agent-readiness#Post-v2 remediation pass` list fixed-cost/yield calibration as still requiring external economic data.

**Fix.** External/product decision: recalibrate fixed costs and yield/price levels (or define an explicit profitability floor) so a competent crop plan can profit; do not invent arbitrary constants. Add a regression probe asserting `profitCents > 0` for a well-managed seed before promotion.

## SB-01 — Cold seedbed warns at order, zeroes yield at settlement (High, NEW)

**Evidence.** Probe on seed 1 day 1: `plant_field corn` returned `OK` with `warnings: ["cold_seedbed:10.0C", ...]`; settlement produced `seedQuality: 0`, `yieldPotentialPerAcre: 0`. Cause: `registry-work-order-planting.ts:580-595` only warns, while `crop-completion.ts:462-474` recomputes `germinationFactor` from completion-day `field.soil.temperatureC`; `germinationFactor` returns 0 below the min (`varieties.ts:146-160`). A warm-date order (day 61) settled at 102.76 bu/ac, so the same inputs are fine when soil is warm.

**Fix.** Capture `orderSoilTempC` in the plant effect (`registry-work-order-planting.ts:555-579`) and price `seedQuality` from it in `crop-completion.ts:462-474`; return a structured `predictedSeedQuality`/`settlementRisk` in the order result so the agent can defer planting. Keep settlement deterministic and bounded `[0,1]`.

## SB-02 — Crusting emergence loss has no live caller (High, NEW)

**Evidence.** `crustingStandFactor` (`timing-curves.ts:192-204`) and `crustingEmergenceLossFraction` (`:358-385`) appear only at their definitions in `src/`; there is no live engine/tool call. `lat.md/crops#Planting timing and weather losses` advertises them as live damage graders, which is false.

**Fix.** In the agronomy night pass (`src/farmbench/engine/agronomy.ts`, near `:886-950`), for stands in `emergence`, compute seeded 48-hour rainfall and call `crustingEmergenceLossFraction(rainMm, field.soil.texture)` (loam/clay_loam only per `CRUSTING_EMERGENCE`), folding the 20–35% loss into `physicalQuality`/stand thinning. Add an integration test asserting lower emergence on a crusted loam stand.

## SB-03 — Population-based replant trigger has no live caller (High, NEW)

**Evidence.** `replantTriggered` (`timing-curves.ts:406-423`) is uncalled in `src/`. `REPLANT_REQUIRED` only fires when `field.cropStand?.stage === 'failed'` (`registry-work-order-planting.ts:131-156`). Probe: a 50%-seed corn stand (`populationFactor: 0.5`, yppA 39.77) ran 15 days with no notice, no observation alert, and no replant advice.

**Fix.** Call `replantTriggered('corn'|'soybean', plantsPerAcre, plantingDay)` in the night pass and in `src/farmbench/engine/observe.ts#buildObservation`; emit a `thin_stand_replant` alert naming `plant_field` with `replant: true` and the `replantEconomics` recommendation. Derive plants/acre from the stand's `populationFactor` and catalog rate.

## SB-04 — Establishment inputs and outcomes are opaque (High, NEW)

**Evidence.** `get_field_status` returns only `{id, stage}` for a crop (`observability.ts:159-192`); `grep` shows no tool references `yieldPotentialPerAcre`, `populationFactor`, `seedQuality`, or the establishment arguments. `get_crop_guide` (`:1002-1108`) gives GDD and zone text but no optimum population/depth/downforce. Probe: `targetPopulationPerAcre: 100000` silently cut yield 34% with no warning.

**Fix.** (a) Add an `establishment` breakdown to the plant result and to field status (`populationFactor`, `seedQuality`, `yieldPotentialPerAcre`, applied depth/population/downforce/seedbed factors). (b) Add `get_seed_population_guide` (SB-07) and an "establishment bulletin" in `get_crop_guide`. (c) Validate `targetPopulationPerAcre` against `seedPopulationBandFor(crop.id)` at order time (`registry-work-order-planting.ts:284-302`) and warn when out of band.

## SB-05 — Frost override is notice-only (Medium-High, NEW)

**Evidence.** `registry-work-order-planting.ts:739-748` writes `frostRiskFlag: true`; `:711` returns `failedStandRisk`; a `grep` of `src/` finds no reader of `frostRiskFlag` and no roll of `failedStandRisk`. `frostPlantingGate` computes the risk (`water-rights.ts:640-685`).

**Fix.** Read the flag on the first emergence night and roll `failedStandRisk` into the nightly kill decision (`src/farmbench/engine/agronomy.ts:886-914`), or remove the flag and the returned risk so the API stops implying modeled consequence.

## SB-08 — Frost gate scope and caller-supplied forecast (Medium, NEW)

**Evidence.** `FROST_TENDER_CROPS` (`water-rights.ts:618-624`) excludes corn; a `forecastMinC: -1` corn order was accepted in the probe. `registry-work-order-planting.ts:688-697` prefers caller-supplied `forecastMinC` over seeded `dailyWeather`.

**Fix.** Seed `forecastMinC` from `dailyWeather(seed, day)` for the field/date and only accept an explicit override with a documented source; consider adding `corn` when `corn_early` is selected.

## SB-06 — Downforce effect is coarse and undocumented (Medium, NEW)

**Evidence.** `downForceEstablishmentFactor` (`crop-interventions.ts:85-96`) is clamped to `[0.85, 1]`; the probe measured a 5% yield loss at 200 psi. The correct 40–150 psi band exists only in a source comment; no tool publishes it.

**Fix.** Replace provisional magnitudes with sourced bands (widen the penalty so soil-fit matters) and publish per-crop depth/downforce/population guidance in `get_crop_guide`.

## SB-07 — Seed-population bands are validation-only (Medium, NEW)

**Evidence.** `seedRateSeedsPerAcre`, `SEED_POPULATION_BANDS`, and `seedPopulationForCrop` (`seed-populations.ts:98-260`) are used only by catalog validation (`assertSeedPopulations`); no tool exposes them. The agent cannot know corn is 33,500 seeds/ac with a 25,000–45,000 band.

**Fix.** Add `get_seed_population_guide` in `src/farmbench/tools/registry/observability.ts` returning `seedPopulationForCrop(crop)` plus the catalog rate, band, and conversion source/confidence.

## SB-10 — Verified working (Info, no fix)

Probe-confirmed on seed 1: establishment arguments reach the `plant_crop` effect and settlement; settled yield responds to depth (102.76 → 41.1 at 0.1 in → 35.96 at 6 in), population (39.77 at half seed; 67.92 with a 100k target), and downforce (97.62 at 200 psi); a bound order binds machine/operator and posts seed cost; thin stands value lower in `get_nav_breakdown` (3,830c vs 1,340c); frost kill is live via `agronomy.ts:905`. Preserve these behaviours with regression tests when implementing SB-01..SB-07.
