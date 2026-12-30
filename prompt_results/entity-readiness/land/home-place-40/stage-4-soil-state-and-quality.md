# Stage 4 — Soil state and quality

**Verdict: Functional at source level (runtime not re-probed).**
Soil texture → capacity/wilting point → water/nutrient/pH stress → yield, and the soil-quality NAV overlay, are live and wired. The `SOIL_QUALITY_CENTS_PER_ACRE` adjustment is per-field soil truth, not a yard-feature adjustment.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `SOIL_TEXTURES` (6 textures), `SOIL_NITROGEN_BASELINES` (bulk density, saturation, active organic N, nitrate/ammonium ranges) | `src/farmbench/engine/soil.ts:27-37,103-161` | source-verified |
| `createSoil` seeds field capacity, wilting point, water, N pools, P/K, pH | `soil.ts:191-218` | source-verified |
| `fieldCapacityMmForTexture`, `wiltingPointMmForTexture` | `soil.ts:265-273`; CAPACITY/WILTING tables `soil.ts:150-177` | source-verified |
| B class maps to loam; opening home-place soil is a fertile limed loam (N 95, P 38, K 200, pH 6.5) | `leases.ts:150-155`; `scenario.ts:96-111` | source-verified |
| pH → yield (`phQualityFactor`) | `soil.ts:754-765`; called by `agronomy.ts:2052,2343`, `nutrient-demand.ts:772` | source-verified |
| Nutrient sufficiency reaches yield | `soil.ts:818-829`; `crop-nutrients.ts:261`, `nutrient-demand.ts:750`, `spatial-nutrients-spray-health.ts:382` | source-verified |
| `applyLime` moves pH toward 6.8 | `soil.ts:733-749`; work-order lime `crop-operations.ts:687-760`; zoned `crop-zone-commit.ts:1828` | source-verified |
| `nutrientMassBalance` / mass-balance invariant | `soil.ts:1015-1165`; `assertNutrientMassBalance` | source-verified |
| `SOIL_QUALITY_CENTS_PER_ACRE = 8_000`, 0.5–1.1 clamp, N/P/K ratios × compaction × deepCompaction × stone write-downs | `scoring.ts:433-437,596-655` | source-verified |
| NAV includes the soil overlay (holding and forced buckets) | `environmentalQualityBreakdown` merged through `collectRawSums`/`computeNav` (`scoring.ts:596-655,1141-1147`); NAV bucket `environmentalQuality` (`scoring.ts:1163-1195`) | source-verified |
| Soil state survives tick/year boundary | `state.fields[].soil` mutated by `updateSoilWithFlux` (`soil.ts:521-666`) through the agronomy tick (`agronomy-field-weather.ts:313`); no year rollover reset | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public read | `get_field_status` publishes texture, organic matter, N/P/K, pH, `soilClass`, compaction, stone load, erosion/runoff, `trafficabilityReason` (`observability.ts:610-680`) |
| Public write | `create_lime_work_order`/`apply_lime` path (`crop-operations.ts:687-760`), `fertilise_field` (`crop-nutrients.ts`), `plant_field`, `install_tile` |
| Engine | `createSoil`, `updateSoilWithFlux`, `applyLime`, `applyNutrientFlux`, `nutrientMassBalance` |
| Night/Clock | Agronomy tick advances weather/soil; no separate Night soil writer except the agronomy phase pass |
| Persisted state | `state.fields[].soil`, `field.compaction`, `field.deepCompaction`, `field.stoneLoad` |
| Invariants | `assertSoilState` bounds water between wilting and capacity; nutrient pools valid (`soil.ts:247-263`); `assertFieldChemicalState` bounds chemistry |
| Ledger/NAV | No ledger posting from soil quality itself; `environmentalQualityBreakdown` signs ± cents by acres × 8,000 × (factor − 1) |
| Observation of quality | `get_soil_report`, `get_soil_status`, field `weedRisk` and `soil` slice |

## Findings

- No dead or unreachable core soil path found.
- **HP-11 (Low): the prompt's "yard features on B ground" soil-NAV framing is not literal.** `environmentalQualityBreakdown` values the whole field's soil (N/P/K, compaction, deep compaction, stone), not the home-yard/shed/hopper features. Because the opening home-place soil is already at the reference N/P/K and pH optimum, the opening NAV soil adjustment is driven only by seeded stone load and compaction. Fix (documentation): describe the overlay as field-soil quality rather than a yard-feature adjustment. Regression: a stony/compacted soil must write NAV down, and a reference soil must be neutral.
