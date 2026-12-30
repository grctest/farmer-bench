# Stage 5 — Interaction with the enterprise

## Scope

Verify the input's effect reaches yield, quality (or herd state, not applicable here) at the right stage and that dependent reads consume persisted truth rather than a caller's claimed application.

## Evidence matrix

| Gate | Public surface / read | Handler / engine path | Persisted truth consumed | Observation | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|
| Crop nutrient drawdown | Agronomy tick (engine system `agronomy`) | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`: computes GDD-window demand with `cropPotentialNutrientUptakeKgHa` and beta uptake shapes, clamps to soil pool (`Math.min(soilDemand, pool)`), debits the soil through `applyNutrientFlux` | `field.soil.phosphorusKgHa` / `potassiumKgHa` (or zoned `zoneSoils`), `cropStand.soilNutrientUptakeKgHa` | `get_nutrient_status` (sufficiency rows, profile), `get_field_status` | — | `source-verified` |
| Quality and yield | Harvest settlement and daily quality sample | `nutrientQuality = min(N/P/K sufficiency) × burn factors × N fruit-set`; `agronomy.ts` writes it into `dailyQuality` and advances `cumulativeQuality`; `crop-completion-harvest.ts` computes `biologicalYield = yieldPotentialPerAcre × cumulativeQuality`, test weight band and grade; `soilMemoryYieldFactor` includes `phosphorusStratification` | `field.cropStand.cumulativeQuality`, `yieldPotentialPerAcre`, `soilMemory` fields | `get_field_status` (stand/GDD), `get_fertilizer_applications`, harvest result | Harvest commodity lot and sale value | `source-verified` |
| Harvest depletion | Harvest work order completion | `settleCropNutrientsAtHarvest` uses `cropNutrientRemovalKgHa` and `NUTRIENT_REMOVALS` (corn: 0.40 lb P₂O₅, 0.30 lb K₂O per bu), plus residue return, capped by the soil pool; the settled soil is written back | Post-harvest `field.soil` P/K | `get_field_status` shows reduced pools | Removal reduces future sufficiency and soil-quality NAV | `source-verified` |
| Soil quality NAV | `scoreFarmRun` → `environmentalQualityBreakdown` | `soilQualityFactor` averages N/P/K ratios against references (`SOIL_N_REFERENCE_KG_HA`, P 38, K 200), clamped to `[0.5, 1.1]`, priced at `SOIL_QUALITY_CENTS_PER_ACRE = 8,000` | `field.soil.phosphorusKgHa`/`potassiumKgHa` | `get_nav_breakdown` (soil bucket) | Terminal NAV changes with soil P/K | `source-verified` |
| No caller-label trust | — | All dependent reads use `state.fields[].soil` and persisted `cropStand`; there is no tool that accepts a claimed yield/quality/application effect as truth. VRA `variable_rate_apply` writes prescriptions/logs only; the actual nutrient move occurs only through the work-order completion path. | `state.workOrders[].effectData` and `lastProgressTick` | `get_fertilizer_applications` reports only completed orders | Expense recognized from consumed lot value, not caller | `source-verified` |

## Timing

- Pre-plant application stores P/K in soil; drawdown starts with crop growth (GDD distributed).
- A late application after crop demand has passed does not retroactively improve the standing crop; its value is next crop's pool (subject to runoff), which is physically consistent.
- A catch: there is no explicit stage gate for P/K, so the "right stage" is enforced only by the natural demand curve, not by a window refusal (PK-08).

## Stage verdict

- Evidence class: `source-verified`; no runtime probe.
- Outcome: **Functional** — P/K reach persisted soil, are drawn down into sufficiency, change daily/cumulative quality and harvest yield, are removed at harvest by the published corn coefficients, and move the soil-quality NAV bucket. Dependent reads use persisted truth.

