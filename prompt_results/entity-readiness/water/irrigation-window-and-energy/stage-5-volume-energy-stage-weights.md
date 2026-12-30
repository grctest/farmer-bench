# Stage 5 — Volume, energy and stage weights

**Prompt scope.** Verify `irrigationVolumeLitres` (`LITRES_PER_ACRE_MM = 4,046.8564224`), `wellCapacityMm`
(1,440 min/day × condition × drought), `irrigationEnergyKwh`, `irrigationEnergyCostCents` (surface
11¢/kWh, reclaimed 10¢/kWh, else 12¢/kWh) and `irrigationStageWeight` (corn flowering 1.5, grain fill
1.25; soybean grain fill 1.4; planted/emergence 0.7) change the persisted field water and the energy
cash cost, not just a notice.

## Evidence matrix

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Volume | `mm × acres × 4,046.8564224` (throws on negative/NaN) | `engine/water-rights.ts#irrigationVolumeLitres` | source-verified |
| Well capacity | `capacityLpm × 1440 × condition/100 × availability / (acres × LITRES_PER_ACRE_MM)`; availability = source drought curve | `engine/water-rights.ts#wellCapacityMm` | source-verified |
| Energy | `(litres / 1e6) × (kWhPerML / clamp(pumpEfficiency, 0.05, 1))` | `engine/water-rights.ts#irrigationEnergyKwh` | source-verified |
| Cost | `round(energyKwh × electricityCentsPerKwh)` | `engine/water-rights.ts#irrigationEnergyCostCents` | source-verified |
| Tariff | purchased right stamps catalog `energyCostCentsPerKwh`; fallback literals surface 11, reclaimed 10, else `DEFAULT_ELECTRICITY_CENTS_PER_KWH = 12` | `tools/registry/water.ts`, `water-rights.ts#applyIrrigateCompletion` | source-verified |
| Stage weight | `IRRIGATION_STAGE_WEIGHTS` named peaks + `planted/emergence 0.7`, `mature/failed 0.5`, default 1.0 | `engine/water-rights.ts#irrigationStageWeight` | source-verified |
| Mutation | `applyIrrigateCompletion` computes `appliedMm` clamped to remaining right and capacity; writes `field.soil.waterMm`, per-zone `soilWaterMm`, `rights[].usedMl`, appends `irrigationEvents[]` | `engine/water-rights.ts#applyIrrigateCompletion` | source-verified |
| Scheduler/Night | reached from `crop-completion.ts#...` when the `irrigate_field` order completes | `engine/crop-completion.ts` | source-verified |
| Ledger | falls through to `postLedgerEntry(utilities debit / cash credit)` when `costCents > 0` | `engine/ledger.ts#postLedgerEntry` | source-verified |
| Observation | `get_water_status.projectedEnergyCostCents` (unreachable via schema, IEW-04); `waterBudget.irrigation.{events,volumeMl,energyKwh,costCents}` in `buildObservation`; `fieldWaterBudget.lastIrrigation*` | `tools/registry/water.ts`, `observe-alerts.ts` | source-verified |
| Invariants | `usedMl ≤ annualLimitMl`, `costCents` safe integer, event ids unique | `invariants-sensing-marketing-water.ts#assertWater` | source-verified |

## Worked arithmetic (source-derived)

40-acre field, 10 mm pass, domestic well (1.8 kWh/ML, 0.65 pump efficiency, 12¢/kWh):

- volume = `10 × 40 × 4,046.8564224 = 1,618,742.57 L = 1.61874 ML`
- energy = `1.61874 × 1.8 / 0.65 = 4.4827 kWh`
- billed cost = `round(4.4827 × 12) = 54¢`
- soil water added at corn flowering (`weight 1.5`) = `15 mm`; at planted (`0.7`) = `7 mm`

Whole-season well (25 ML): `25 × 1.8 / 0.65 × 12 = 831¢` vs a one-year 40-acre right purchase of
`117,500¢` ⇒ energy is **0.7%** of purchase (IEW-02).

## Defects

- **IEW-06 (Medium):** `deliveryFactor = stageWeight × uniformity × setback` multiplies
  `appliedMm` to produce the soil-water change, while the permit (`usedMl`) and the bill use
  `appliedMm`. At flowering the agent receives 1.5× the metered water for the same permit debit and the
  same energy bill — the weight acts as free water, not as yield value.
- **IEW-02 (Medium):** the energy cost is economically negligible (see arithmetic).
- **IEW-04 (Medium):** the only pre-commitment energy projection (`get_water_status` `plannedMm`) is
  not admitted by the tool schema.

## Result

**Pass with caveats.** All four formulas match the prompt's exact constants and change persisted state
and cash (not just notices). Stage weighting is consequential but semantically inverted (IEW-06) and
energy is economically thin (IEW-02). No runtime probe executed.
