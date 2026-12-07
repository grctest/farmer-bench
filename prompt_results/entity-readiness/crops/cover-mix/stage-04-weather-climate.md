# Stage 4 — Weather and climate: good and bad

**Stage question:** Is the 0/25 °C, 750 °C-day GDD driven by real weather, with crusting, water stress, heat, hail and frost reaching real gates and a biomass/termination forecast published?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | n/a | — |
| Repeatable & economical | n/a | — |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| GDD Celsius from base/upper | `src/farmbench/engine/phenology.ts:439` (`gddForDay`) | source-verified | confirmed |
| Fahrenheit scaled ×1.8 not ±32 | `src/farmbench/catalog/crops.ts:75-95` (`assertCanonicalGddUnits`) | source-verified | confirmed |
| Soil-temperature gate | `src/farmbench/engine/timing-curves.ts:142` (`cover_mix.minSoilTempC:4`), `:212` | source-verified | **4 °C, not 0 °C** |
| Water stress | `src/farmbench/engine/yield.ts:195` (`WATER_STRESS_KY`), `:94` (`waterStressFactor`) | source-verified | confirmed |
| Crusting emergence loss | `timing-curves.ts#crustingEmergenceLossFraction` | source-verified | confirmed |
| Cover stage from thermal time | `phenology.ts:551` (`coverMixStageForStand`) | source-verified | confirmed |
| Biomass from GDD fraction | `phenology.ts:532` (`coverMixBiomassKgHa`) | source-verified | confirmed |
| Termination window published | `observability.ts:1108-1114` (startDay 60, endDay 151) | source-verified | confirmed |

## Full trace

`dailyWeather` → `effectiveGddForDay`/`solarGddModifier` → `advanceStandDayWithClimate` → cover GDD fraction → `coverMixBiomassKgHa`/`coverMixStageForStand` → field status and termination.

## Source-verified specifics

- Cover-mix GDD is in Celsius and the catalog unit gate prevents a Fahrenheit field.
- Biomass and stage are derived from accrued thermal time and planting fitness, not from prior residue (`phenology.ts:532`).

## Gaps

- **CM-GATE-L1:** the establishment gate is 4 °C (`minSoilTempC:4`) while the prompt describes a 0 °C base gate. A 2 °C seedbed would be refused even though the GDD base is 0.
- No runtime probe.
