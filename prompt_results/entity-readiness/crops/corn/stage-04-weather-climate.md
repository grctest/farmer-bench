# Stage 4: Weather and climate — good and bad

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_weather_forecast`, `get_field_status`, work-order windows. |
| Exported schema | Weather data from state; no caller-set weather. |
| Registration / availability | Registered once. |
| Handler / dispatcher | `gddForDay`/`effectiveGddForDay` in phenology; live stress in `yield.ts#WATER_STRESS_KY`/`etDeficitYieldFactor`; `timing-curves.ts#floweringHeatYieldFactor`, `#crustingEmergenceLossFraction`, `#replantTriggered`. |
| Engine mutation | Biological yield responds to stage Ky (0.4 V6–V12, 1.5 VT–R1), heat, green snap, hail, frost and disease helpers. |
| Scheduler / Night caller | `runTick` advances daily weather and GDD. |
| Persisted state / invariants | Weather/history persist; invariant hub validates. |
| Observation / alert | `predictedFloweringDayFor` publishes a planning date; alerts for heat/spray windows. |
| Ledger / NAV settlement | Effects reach yield at harvest, not at read time. |
| Exact source symbols | `yield.ts#WATER_STRESS_KY#etDeficitYieldFactor`; `timing-curves.ts#floweringHeatYieldFactor#CRUSTING_EMERGENCE`; `yield.ts#waterStressFactor` (advisory). |

## Stage-specific reality

GDD is Celsius with 1,425 °C-days to maturity and a 10 °C soil gate; a Fahrenheit input is scaled ×1.8 (not ±32) in the conversion helper. Warm-but-not-extreme seasons with tassel rain help; crusting, waterlogging, ET deficit, flowering heat, green snap, hail, frost and disease reduce yield through live helpers. The named `waterStressFactor` helper is advisory-only — live stress uses the Ky table (CR-03).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Live stress via Ky/heat/crusting helpers | `yield.ts#WATER_STRESS_KY`; `timing-curves.ts#floweringHeatYieldFactor#crustingEmergenceLossFraction` | source-verified | full |
| `waterStressFactor` advisory-only | `yield.ts#waterStressFactor:89,175` (barrels only) | source-verified | partial — CR-03 |
| Flowering date published | `predictedFloweringDayFor` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- **CR-03 (Low)** — Legacy stress helper advisory-only.

## Stage verdict

Weather effects are live; one named legacy helper is advisory-only and should be documented as such.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.
