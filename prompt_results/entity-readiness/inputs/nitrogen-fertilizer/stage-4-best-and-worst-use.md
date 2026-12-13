# Stage 4: Best and worst use

Entity `fertilizer-n`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Best use: split timing | `splitNitrogenEfficacy` returns 0.67 for one pass, 0.75 for two passes in one stage and 1.0 for two distinct stages; prior same-year completed N orders are counted (`src/farmbench/engine/nutrient-timing.ts:244-267`; `src/farmbench/engine/crop-operations.ts:493-512`). | source-verified |
| Best use: incorporation | Unincorporated urea takes 0.8 (and 0.55 after ≥15 mm rain would apply, but is unreachable — N-2) (`src/farmbench/engine/nutrient-timing.ts:305-331`). | source-verified |
| Best use: fall timing | Fall N keeps 87.5 % at zero spring rain versus 96 % for non-fall, falling with spring precipitation and recovering 10 points with an inhibitor (`src/farmbench/engine/nutrient-timing.ts:35-53`). | source-verified |
| Worst use: over-application burn | `burnFactorsForSoil` cuts quality when soil N exceeds 1.4× crop demand (floor 0.3, slope 0.25), and the same factor is applied per cell in the grid kernel (`src/farmbench/engine/spatial-nutrients-spray-health.ts:77-98, 254-301`). | source-verified |
| Worst use: leaching/denitrification | Applied N becomes nitrate; drainage leaches up to 15 % of the nitrate pool and wet soil denitrifies (`src/farmbench/engine/soil.ts:492-515, 590-621`). | source-verified |
| Worst use: excess at fruit set | Pumpkin/dry bean quality falls above 1.25× demand; corn is penalised at VT when supply is short (`src/farmbench/engine/crop-nutrients.ts:92-125`). | source-verified |
| Worst use: out-of-window | A top-dress past flowering/grain-fill/mature is refused for corn, early corn, soybean, wheat, barley and potato (`src/farmbench/engine/nutrient-timing.ts:269-293`; `src/farmbench/tools/registry-work-orders.ts:1349-1368, 1567-1593`). | source-verified |
| Carryover | Unused soil N persists and feeds the next stand; nitrate credit decay is a 60-day half-life read from soil tests (`src/farmbench/engine/nutrient-timing.ts:128-144`). | source-verified |
| Observability | `get_nutrient_status` and `get_nitrogen_balance` are registered reads (`src/farmbench/tools/registry/observability.ts:2578-2580, 2668-2670`); field status publishes soil N and nitrate/ammonium (`src/farmbench/engine/observe-views.ts:2429-2433, 2829-2833`). | source-verified |

## Trace

- Public tools: `fertilise_field` (`src/farmbench/tools/registry/field-work.ts:588`), `get_nutrient_status`, `get_nitrogen_balance` (`src/farmbench/tools/registry/observability.ts:2578, 2668`).
- Handler/engine mutation: retention at `src/farmbench/engine/crop-operations.ts:479-528, 557-597`; uptake burn at `src/farmbench/engine/crop-nutrients.ts:192-322`.
- Persisted state: soil pools, pH, `fertilizerApplications`, stand `cumulativeQuality`.
- Observation/alert: `nutrient:status` event alert (`src/farmbench/engine/observe-alerts.ts:1183-1192`) plus the dedicated nutrient tools.
- Ledger/NAV: no settlement at this stage; cost was posted at application (stage 3).

## Findings

- **N-3 (Medium):** the wet-spring retention used by an order is caller-driven. `fallNitrogenOrderCheck` reads an optional caller `springPrecipMm` and defaults it to 0 (`src/farmbench/tools/work-order-planning.ts:388-423`; caller at `src/farmbench/tools/registry-work-orders.ts:1631-1645`), while a state-derived helper `wetSpringRetentionFromHistory` already exists (`src/farmbench/engine/nutrient-timing.ts:90-100`). Omitting the argument always yields the best retention, so an agent controls its own leaching penalty.
- **N-7 (Low):** the `nutrient:status` alert does not cover N sufficiency. It fires on erosion loss or `phosphorusKgHa > 12`/`potassiumKgHa > 90` (`src/farmbench/engine/observe-alerts.ts:1183-1192`); no alert names `fertilise_field` for an N-deficient stand, so the deficiency readout exists only on demand.

## Stage verdict

**Partial.** Good and bad use do move quality, burn, leaching, pH and carryover in different directions, but the worst-case rain loss is unreachable (N-2) and the spring-wetness loss is caller-controlled (N-3).
