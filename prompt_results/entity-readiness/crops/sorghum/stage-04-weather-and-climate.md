# Stage 4 – Weather and climate: good and bad

**Stage question:** Is GDD Celsius at 10/38 base/ceiling with a 1,300 target, does flowering heat respect the 38 °C ceiling, and is the drought curve genuinely flatter than corn's while extreme heat still hurts?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass – forecast/weather fields exposed | source-verified |
| Reachable | Pass – `get_field_status`/forecast available | source-verified |
| Executed | Pass – daily GDD advances the stand | source-verified |
| Effective | Pass – heat and water stress change yield/quality | source-verified |
| Observable & recoverable | Pass – `predictedFloweringDay`, stress diagnostics | source-verified |
| Settled & durable | Pass – weather seeded per year | source-verified |
| Repeatable & economical | Pass – deterministic per seed | source-verified |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| GDD Celsius, upper ceiling applied | `phenology.ts:439-463` (`gddForDay`, `Math.min(tMaxC, upperTempC)`) | SV | ceiling respected |
| Upper ceiling 38 | `sorghum.json:4-10`; stand `upperTempC` | SV | highest in catalog |
| Fahrenheit input converts ×5/9−32 | `core/units.ts:152-158` (`fahrenheitToCelsius`) | SV | correct formula, not ±32 |
| Flowering heat rule threshold 38 | `timing-curves.ts:646-652` (`FLOWERING_HEAT_RULES.sorghum`) | SV | 38 °C, 2–4%/day |
| Flowering heat group routed | `crop-zones.ts:1484-1486` | SV | sorghum mapped |
| Drought curve flatter than corn | `yield.ts:196-207` (corn 1.3/1.5 vs sorghum 0.65) | SV | shallower |
| Every sorghum stage maps to overall Ky | `yield.ts:275-278` | SV | no harsh stage spike |
| Predicted flowering published | `phenology.ts:399,671` (`predictedFloweringDayFor`) | SV | live |

## Trace

`dailyWeather`/`weatherYearFor` (`weather.ts`) → daily Tmin/Tmax → `gddForDay(base, tMin, tMax, upper=38)` → `effectiveGddForDay` with solar modifier → `advanceStandDayWithClimate` → stage progression toward 1,300 → `floweringHeatYieldFactor` reads `FLOWERING_HEAT_RULES.sorghum` at flowering → quality/yield. Water: ET deficit → `etDeficitYieldFactor` over `WATER_STRESS_KY.sorghum` (0.65) → `waterStressKyDiagnostics` published via observation (`observe-alerts.ts`, `tools/registry/observability.ts`).

## Source-verified specifics

- **The drought hedge is real and source-verifiable:** sorghum's Ky is 0.65 at every stage vs corn's 1.3 overall and 1.5 at flowering, so the same ET deficit cuts sorghum yield roughly half as much as corn.
- Extreme heat still bites: above 38 °C the flowering rule applies 2–4%/day loss, and GDD accumulation caps at 38, so the crop is not invincible.
- The prompt's "missing Ky → generic fallback" concern does not apply; there is no generic fallback for sorghum, it has its own entry.

## Gaps

- I did not run a season to observe an actual 38 °C+ flowering event; the heat-loss magnitude is source-read, not runtime-probed.
