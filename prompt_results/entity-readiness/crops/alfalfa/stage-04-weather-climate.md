# Stage 4 — Weather and climate: good and bad

**Stage question:** Is alfalfa's per-cut GDD (5/30 °C, 1,000 °C-days) driven by real weather, with crusting, water stress, heat, hail, frost and rain-on-hay reaching real gates rather than only notices?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | n/a | — |
| Repeatable & economical | n/a | — |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| GDD computed in Celsius from base/upper | `src/farmbench/engine/phenology.ts:439` (`gddForDay`) | source-verified | confirmed |
| Fahrenheit is scaled ×1.8, never ±32 | `src/farmbench/catalog/crops.ts:75-95` (`assertCanonicalGddUnits` rejects ambiguous keys) | source-verified | confirmed |
| Soil-temperature gate 5 °C for alfalfa | `src/farmbench/engine/timing-curves.ts:134` (`minSoilTempC:5`), `:212` (`soilTemperatureGate`) | source-verified | confirmed |
| Water stress via `WATER_STRESS_KY` / `waterStressFactor` | `src/farmbench/engine/yield.ts:195`, `:94`, alfalfa entry `:201` | source-verified | confirmed |
| Water-stress diagnostics reach observation/tool output | `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` used in `observe-alerts.ts` and `tools/registry/observability.ts` | source-verified | confirmed |
| Crusting emergence loss curve | `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction` | source-verified | confirmed |
| Predicted flowering/cut date | `src/farmbench/engine/phenology.ts:23` (`predictedFloweringDayFor`) | source-verified | confirmed |
| Rain on curing hay raises moisture and drops quality | `src/farmbench/engine/forage.ts:575-595` (`advanceCuring`) | source-verified | confirmed |
| Three-day dry cut window published | `src/farmbench/engine/forage.ts:1208` (`forageCutWindow`) | source-verified | confirmed |

## Full trace

`dailyWeather`/`weatherYearFor` (`src/farmbench/engine/weather.ts`) → `effectiveGddForDay`/`solarGddModifier` (`phenology.ts:1064`, `:1103`) → `advanceStandDayWithClimate` (`phenology.ts:1129`) → stand GDD/quality → `waterStressFactor` (`yield.ts:94`) → yield/quality → harvest moisture via `estimateFieldHarvestMoisturePct` (`harvest-moisture.ts:30`) and `advanceCuring` (`forage.ts:575`) → bale grade/price.

## Source-verified specifics

- GDD unit discipline is enforced at catalog load (`assertCanonicalGddUnits`), so a Fahrenheit-labelled field cannot silently enter the engine.
- Rain on a curing windrow adds ~9 moisture points and −6 quality per rain day (`forage.ts:579-586`), which then flows into `foragePriceFactor({rainedOn})` at baling (`forage.ts:963`).
- `predictedFloweringDayFor` is stamped onto the stand at creation (`phenology.ts:374`) so a cut can be planned.

## Gaps

- Heat, hail and frost were not traced to alfalfa-specific yield terms beyond the generic sensitivity weights; labelled partially verified.
- No runtime probe of the weather sequence.
