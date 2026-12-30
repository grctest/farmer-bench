# 06 — Planting calendar: right, too early, too late

**Scope:** Apr 10–May 25 window, Apr 15–May 5 optimum, day-155 final planting, slopes, soil-temperature gate, void factor and replant path.

**Run identity:** seed 1, `standard`, default opening, `full`/`herd`, `baseline`, 365 days. Evidence: `source-verified` + `committed-artifact`; no runtime probe.

## Evidence matrix

| Gate | Check | Result | Evidence |
|---|---|---|---|
| Exposed | Window Apr 10–May 25, optimal Apr 15–May 5 | pass (`corn_early.json`) | committed-artifact |
| Exposed | `PLANTING_SLOPES.corn_early` (opt day 115, early .004, late .012, min 10 °C) | pass | source-verified |
| Exposed | `CALIBRATED_PLANTING_WINDOWS.corn_early` (opt 105–125, min 10 °C) | pass | source-verified |
| Effective | `calibratedPlantingYieldFactor` is the live settlement curve | pass (`crop-completion.ts:852`) | source-verified |
| Effective | `plantingDateYieldFactor` fallback exists | pass | source-verified |
| Effective | `soilTemperatureGate` + `calibratedPlantingSoilTempGate` | pass (`timing-curves.ts:214,422`) | source-verified |
| Effective | Final planting day 155 | **caveat** — comes from provisional `RMA_CROP_PROFILES.corn_early`, contradicting "non-RMA" (F-05) | source-verified |
| Effective | `FINAL_PLANTING_VOID_FACTOR` applied after deadline | pass — `finalPlantingCoverage` → `FINAL_PLANTING_VOID_FACTOR` (0.7) in `crop-completion.ts:861` | source-verified |
| Effective | Late planting penalty steeper than corn | **partial** — legacy `PLANTING_SLOPES` is steeper (.012 vs .009) but live calibrated tiers reuse corn's .005/.015 (F-04) | source-verified |
| Effective | Replant work order produces a new stand | **fail** for thinned hybrid stands — no `REPLANT_TRIGGERS.corn_early` (F-01) | source-verified |

## End-to-end trace

1. **Booking:** `plant_field` accepts the crop; the booking gate reads the planting window and soil temperature.
2. **Settlement:** `applyPlantCompletion` computes `plantingJanDay`, applies `calibratedPlantingYieldFactor` (the live curve) — or `plantingDateYieldFactor` when uncalibrated — plus herbicide carry-over and unharvested carry-over factors.
3. **Cold/early:** `soilTemperatureGate`/`calibratedPlantingSoilTempGate` gate the day; below 10 °C the stand accrues no GDD and is exposed to crusting via `crustingEmergenceLossFraction`, which can lead to `replantTriggered` — blocked for `corn_early` (F-01).
4. **Late:** past day 155, `finalPlantingCoverage` returns `void_uninsured` unless overridden, multiplying fitness by 0.7 with no insurance coverage.
5. **Variety:** selecting `corn_early_95rm` clamps the GDD target to 1,150 (within ±10% of 1,250); a variety-less planting keeps 1,250.

## Stage verdict

**Partially functional.** Window, soil gate, calibrated curve and void factor are live; the live late penalty is not steeper than corn (F-04), the non-RMA premise is contradicted by the provisional RMA profile (F-05), and the early-crust replant path is missing (F-01). No runtime probe was performed.
