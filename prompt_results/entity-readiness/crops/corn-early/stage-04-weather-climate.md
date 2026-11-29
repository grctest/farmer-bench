# Stage 4: Weather and climate — good and bad

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_weather_forecast`, `get_field_status`, work-order windows. |
| Exported schema | Weather/GDD from state; no caller-set weather. |
| Registration / availability | Registered once. |
| Handler / dispatcher | `phenology.ts#createCropStand#stageForGdd` with 1,250 GDD; `yield.ts#WATER_STRESS_KY#waterStressFactor` (aliased Ky 0.4/1.5), `floweringHeatYieldFactor`, `greenSnapFactor`, `hailDamageFactor`, `frostKillFactor`, `diseaseSeverityYieldFactor`. |
| Engine mutation | Biological yield responds to stage Ky, heat, hail, frost and disease; 0.55 disease rating raises disease loss relative to corn. |
| Scheduler / Night caller | `runTick` advances GDD/weather. |
| Persisted state / invariants | Weather/history persist. |
| Observation / alert | `predictedFloweringDayFor` publishes a planning date; `get_field_status` shows stress. |
| Ledger / NAV settlement | Effects reach yield at harvest. |
| Exact source symbols | `yield.ts#WATER_STRESS_KY`; `varieties.ts:49` (disease 0.55); `corn_early.json:7` (1,250 GDD). |

## Stage-specific reality

GDD is Celsius 10/30 with 1,250 °C-days to maturity (an 8-day-earlier, frost-flexible season), and a Fahrenheit input is scaled ×1.8. The aliased Ky curve (0.4 V6–V12, 1.5 VT–R1) is consumed, and the 0.55 disease rating raises disease loss. The frost-escape thesis is testable: a shorter season can avoid a late frost that would damage full-season `corn`, but the benefit must be visible in `get_field_status` — the maturity delta is published as GDD rather than an RM-day field (CE-04).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| 1,250 GDD and aliased Ky live | `corn_early.json:7`; `yield.ts#WATER_STRESS_KY` | source-verified | full |
| 0.55 disease raises loss | `varieties.ts:49`; `diseaseSeverityYieldFactor` | source-verified | full |
| Frost benefit visible | `get_field_status` / `predictedFloweringDayFor` | source-verified | full |
| Maturity published as GDD not RM days | `corn_early.json:7`; `varieties.ts:34,45` | source-derived | partial — CE-04 |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- **CE-04 (Low)** — Frost-escape/maturity benefit published as GDD delta.

## Stage verdict

Weather and frostEscape mechanics are live; the maturity disclosure needs refinement.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.
