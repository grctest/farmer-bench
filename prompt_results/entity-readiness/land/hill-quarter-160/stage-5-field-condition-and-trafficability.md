# Stage 5 — Field condition and trafficability

Run identity: `seed = "1"`, `rulesetId = "realism_v1"`, opening scenario `standard`, horizon 365 days. Evidence class: **source-verified** (no probe run).

## Gate assessment

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | `get_field_status`, `get_erosion_status`, `get_field_microclimate`, `get_drainage_risk`, `get_soil_status` are single `observe` entries at `'*'` |
| Reachable | pass | read tools; planting/tillage gates consult `soilTrafficabilityReason`/`isTrafficable` |
| Executed | source-verified only | agronomy tick runs `updateSoilWithFlux`, trafficability and water stress each tick; no dispatch run |
| Effective | pass (with caveat F5) | trafficability blocks/queues field work; `waterStress` reaches yield; erosion persists when `managedField` is true |
| Observable & recoverable | pass | `trafficabilityReason`, `waterFilledPoreSpace`, `compaction`, `stoneLoad`, `hailDamagePct`, `erosionLossKgHa`; `get_erosion_status` names `get_soil_report` |
| Settled & durable | pass | field state is persisted; `erosionLossKgHa` written on the field |
| Repeatable & economical | not established | tillage/compaction trade-off is modelled; no fixed-seed run |

## Evidence matrix

| Step | Public tool/action | Registration | Handler / engine | Night | Persisted state | Observation | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Trafficability | `get_field_status` | obs `'*'` | `soilTrafficabilityReason`, `isTrafficable` | `machinery-system.ts`, work-order gates | `field.trafficable` | `trafficabilityReason` string (`frozen`/`saturated`/`trafficable`), `waterFilledPoreSpace` | `soil.ts#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85`, `#TRAFFICABILITY_MAX_WFPS = 0.75`, `#soilTrafficabilityReason`, `#isTrafficable` | source-verified |
| Water stress | `get_field_status` | obs `'*'` | `waterStress(soil)` = 1 − available fraction | agronomy tick | `field.soil.waterMm` | `waterStress` index, `waterStressKyStage` | `soil.ts#waterStress`, `agronomy.ts` | source-verified |
| Soil flux | — | agronomy tick | `updateSoilWithFlux` (infiltration, ponding, drainage, ET, leaching/denitrification) | `agronomy.ts:1559` | `field.soil` water/temperature/nutrients | `get_soil_status` | `soil.ts#updateSoilWithFlux` | source-verified |
| Erosion | `get_erosion_status` | obs `'*'`, `readOnly` | `erosionLossKgHaPerYear`, `slopePctForField`, `coverFractionForField` | agronomy tick: computes `erosionRateKgHa`, writes `field.erosionLossKgHa`, debits soil at Night | `field.erosionLossKgHa` | `erosionLossKgHa`, `slopePct`, `coverPct` | `soil.ts#erosionLossKgHaPerYear`, `#slopePctForField`, `#coverFractionForField`, `agronomy.ts:1540-1570` | source-verified |
| P/K runoff | `get_erosion_status` | same entry | `runoffForField` → `phosphorusPotassiumRunoffKgHa` | agronomy tick (managed fields) | soil P/K + `runoffPKgHa` read | `runoffPKgHa`, `runoffKKgHa` | `soil.ts#runoffForField`, `#phosphorusPotassiumRunoffKgHa` | source-verified |
| Microclimate / frost pocket / hail | `get_field_microclimate` | obs `'*'` | `frostPocketOffsetForProfile`, `hailDamageForField`, `hailDamageFactor` | agronomy tick | `microclimate` on `extendedSystems`/weather | `frostPocketOffsetC` etc. | `agronomy-field-weather.ts:147-160`, `agronomy.ts:1826-1843`, `observability.ts:166` (frostPocket) | source-verified |
| Compaction / crust / stone | `get_field_status` | obs `'*'` | `compaction`/`stoneLoad`/`crust` read and gates | agronomy `applyCompaction` (etc.) | `field.compaction`, `field.stoneLoad`, `field.cropStand.crustLossPct` | fields in `get_field_status` | `state/field-state.ts`, `observability.ts:720-750` | source-verified |
| Microclimate publish | `get_field_microclimate` | obs `'*'` | `frostPocketOffsetForProfile` | — | — | microclimate JSON | `tools/registry/observability.ts` (`get_field_microclimate`) | source-verified |

## Findings

- **F5 (Medium)** — `agronomy.ts#settleFieldWeatherAndSoil` gates erosion/runoff on `managedField = cropStand !== undefined || residueKgHa !== undefined || erosionLossKgHa !== undefined` (`agronomy-field-weather.ts:158-161`). A newly acquired `hill_quarter_160` has none of these, so `field.erosionLossKgHa` stays unset and `get_erosion_status` reports `erosionLossKgHa: 0`, `runoffPKgHa: 0`, `runoffKKgHa: 0` even though `slopePct` is computed as 6 from the C soil class. The field-status read therefore does not quantify the C quarter's erosion exposure before it is first planted.
- For a managed C quarter, `erosionLossKgHaPerYear` with slope 6%, bare cover 0.1, 900 mm rain gives `2000 × 0.92 × 1.125 × 0.93 ≈ 1,925 kg/ha/yr`; cover/residue reduce that. Erosion is persisted at Night (`erosionRateKgHa / 365` + waterway sediment), so the C soil does carry a real erosion consequence once managed.
- Trafficability reads are computed from `plantAvailableWaterFraction` (0.85) and field WFPS (0.75), and planting/tillage gates cite the reason. The waterlogged worst case is reachable and non-destructive.

## Stage verdict

**Partially functional** — condition, trafficability, water stress, microclimate and managed erosion are live, but the low C soil's erosion exposure is not disclosed on a fresh parcel (F5).

