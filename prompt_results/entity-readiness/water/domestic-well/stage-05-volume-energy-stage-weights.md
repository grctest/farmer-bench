# Stage 5 - Volume, energy and stage weights

**Stage question:** Do volume conversion, well capacity with drought, pumping energy and tariff, and stage weights change persisted field water and cash rather than only a notice?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Volume = mm × acres × 4,046.8564224 L/acre-mm | `src/farmbench/engine/water-rights.ts#LITRES_PER_ACRE_MM` (60), `#irrigationVolumeLitres` (762-776) | source-verified | confirmed |
| Well capacity = LPM × 1,440 × condition × (1 − 0.25·drought) / (acres × L/acre-mm) | `#wellCapacityMm` (286-301) | source-verified | confirmed |
| At 138 LPM on 240 ac: 138×1440/(240×4046.86) = 0.205 mm/day; on 40 ac: 1.227 mm/day | arithmetic | source-verified arithmetic | confirmed |
| Energy kWh = ML × energyPerMl / pump efficiency (0.05..1) | `#irrigationEnergyKwh` (793-806) | source-verified | confirmed |
| Energy cost = kWh × tariff (persisted right tariff or 12¢ default) | `#irrigationEnergyCostCents` (812-829); `src/farmbench/tools/registry/water.ts` (261-272) | source-verified | confirmed |
| Stage weights table and fallbacks (peak, 0.7 seedling, 0.5 mature/failed) | `#IRRIGATION_STAGE_WEIGHTS` (831-849), `#irrigationStageWeight` (851-875) | source-verified | confirmed |
| Settlement applies the depth to field soil water and records the event | `#applyIrrigateCompletion` (1670-1900) | source-verified | confirmed |
| Energy cost at the published rate is ≈0.13¢/acre-mm (1.8/0.65×12 = 33.2¢/ML) | arithmetic | source-verified arithmetic | calibration note |

## Trace

Order with `mm` → feasibility at acres → completion clamps to remaining limit/capacity → soil water += appliedMm → well capacity consumed for the day → irrigation event persisted → energy ledger debit (integer cents).

## Gaps

- Calibration note: the catalog's 1.8 kWh/ML is physically low for pumping (≈0.13¢ per acre-mm), so energy does not constrain irrigation. Recorded as an economic caveat, not a code defect (provenance `estimate`/`low`).
