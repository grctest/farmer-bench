# Stage 5 - Volume, energy and stage weights

**Stage question:** Do volume, capacity, pumping energy at the source tariff and stage weights change persisted field water and the energy cash cost?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass (with IEW-01 caveat) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence Matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Volume = mm × acres × 4,046.8564224 | `src/farmbench/engine/water-rights.ts#LITRES_PER_ACRE_MM` (60), `#irrigationVolumeLitres` (762-776) | source-verified | confirmed |
| Capacity = LPM × 1,440 × condition × (1 − 0.25·drought) / (acres × L/acre-mm) | `#wellCapacityMm` (286-301) | source-verified | confirmed |
| Energy kWh = ML × kWh/ML ÷ pump efficiency | `#irrigationEnergyKwh` (793-806) | source-verified | confirmed |
| Energy cents = kWh × tariff (persisted right tariff, else source-type fallback 11/10/12) | `#irrigationEnergyCostCents` (812-829); `#applyIrrigateCompletion` (1845-1855) | source-verified | confirmed |
| Stage weight multiplies the effective soil water gain, while permit and energy meter the pumped mm | `#applyIrrigateCompletion` (1793-1830) | source-verified | confirmed |
| Uniformity and setback multiply the same delivery factor | `#applyIrrigateCompletion` (1816-1830) | source-verified | confirmed |
| Energy at published rates is negligible (well ≈33¢/ML, surface ≈15¢/ML) | arithmetic | source-verified arithmetic | **IEW-02** |
| The held right's drought cut is the well formula, not the source cutoff | `#wellCapacityMm` (297-299) | source-verified | **IEW-01** |

## Trace

Order mm → feasibility → completion clamps → deliveryFactor (stage × uniformity × setback) → soil water += effectiveMm → energy on pumped mm → ledger.

## Gaps

- **IEW-01:** drought basis mismatch.
- **IEW-02:** energy calibration makes the cash term negligible.
