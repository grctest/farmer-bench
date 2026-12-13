# Stage 5 - Volume, energy and stage weights

**Stage question:** Do volume conversion, capacity, pumping energy at the surface tariff and stage weights change persisted field water and cash?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial (drought basis mismatch - WRA-03) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Volume = mm × acres × 4,046.8564224 | `src/farmbench/engine/water-rights.ts#LITRES_PER_ACRE_MM` (60), `#irrigationVolumeLitres` (762-776) | source-verified | confirmed |
| Capacity = LPM × 1,440 × condition × (1 − 0.25·drought) / (acres × L/acre-mm) | `#wellCapacityMm` (286-301) | source-verified | confirmed |
| At 315 LPM: 0.934 mm/day on 120 ac; at 138 LPM: 1.227 mm/day on 40 ac | arithmetic | source-verified arithmetic | confirmed |
| Energy kWh = ML × energyPerMl / pump efficiency | `#irrigationEnergyKwh` (793-806) | source-verified | confirmed |
| Tariff is the persisted right tariff (11¢ for the river) | `#applyIrrigateCompletion` (1845-1855); `#irrigationEnergyCostCents` (812-829) | source-verified | confirmed |
| Stage weights: peaks per crop, 0.7 seedling, 0.5 mature/failed | `#IRRIGATION_STAGE_WEIGHTS` (831-849), `#irrigationStageWeight` (851-875) | source-verified | confirmed |
| The same `wellCapacityMm` 25% drought cut applies to the surface right | `#wellCapacityMm` (297-299) | source-verified | **WRA-03** |
| Energy at 0.9 kWh/ML, 0.65 efficiency and 11¢ is ≈15.2¢/ML (0.06¢/acre-mm) | arithmetic | source-verified arithmetic | calibration note |

## Trace

Order mm → feasibility (well capacity formula) → completion clamp → soil water += effectiveMm (stage weight × uniformity × setback) → event volume/energy → ledger.

## Gaps

- **WRA-03:** the well-style drought cut is used for a surface right.
- Calibration note: the published energy figures make pumping cost negligible.
