# Stage 4 — Weather and climate: good and bad

**Stage question:** Is GDD Celsius with 0/25 °C base/upper and 750 °C-days, is a Fahrenheit input scaled by 1.8, do frost/crusting/waterlogging/ET deficit reach the stand, and is a biomass/termination forecast published?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| GDD is Celsius degree-days | `src/farmbench/engine/phenology.ts#gddForDay`; unit convention in `lat.md/core-primitives.md` | source-verified | confirmed |
| Fahrenheit input scales ×1.8 (never ±32) | `src/farmbench/catalog/crops.ts#assertCanonicalGddUnits` (doc: "scaled with 1.8 and never by adding or subtracting 32") | source-verified | confirmed |
| Base 0 / upper 25 / target 750 consumed by the stand | `src/farmbench/engine/phenology.ts#createCropStand` (input from catalog), `#advanceStandDayWithClimate` | source-verified | confirmed |
| Soil-temperature gate is 4 °C, not the 0 °C GDD base | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.cover_mix` (`minSoilTempC: 4`, lines 142-149) | source-verified | **drift (CM-09, Low)** |
| Crusting loss and replant trigger | `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`, `#crustingStandFactor`, `#replantTriggered` | source-verified | confirmed |
| ET-deficit water stress is the live factor | `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor`; `cover_mix` Ky row at line 777 | source-verified | confirmed |
| Frost hardiness −8 °C for cover_mix | `src/farmbench/engine/crop-kill-gates.ts#hardinessThresholdC` (case `cover_mix`), mirrored in `src/farmbench/engine/water-rights.ts` | source-verified | confirmed |
| Waterlogging via soil water/trafficability | `src/farmbench/engine/soil.ts#isTrafficable`, `src/farmbench/engine/agronomy.ts` field pass | source-verified | confirmed |
| Biomass potential published | `get_field_status` `coverMix.forageKgHa` / `nitrogenCreditPotentialLbAc` (`src/farmbench/tools/registry/observability.ts` ~1123-1168) | source-verified | confirmed |
| Termination window published | same block (`terminationWindow` 60-151) | source-verified | confirmed (advisory only) |
| No vernalization requirement is modelled | `cover_mix.json` `gdd.vernalization_included: false` | source-verified | confirmed |

## Trace

`dailyWeather(seed, day)` → `gddForDay` clipped to base/upper → `advanceStandDayWithClimate` applies photoperiod and stress gates → `coverMixBiomassKgHa` publishes biomass → termination reads the same thermal fraction. Frost kill for −8 °C hardiness applies through `hardinessThresholdC`; crusting and waterlogging follow the shared stand path.

## Gaps

- The soil gate (4 °C) differs from the 0 °C GDD base; either is defensible, but the prompt's description of a 0 °C establishment gate is not what source implements (CM-09, Low).
- No explicit weather-driven termination deadline; the 60-151 spring window is a literal and is not enforced by the terminate tool (CM-10, Low).
- No standalone cover-mix biomass *forecast*; only current biomass and N potential are published. The agent can infer timing from GDD-to-maturity in the stand, so this is a Low observation gap.
- No runtime probe.
