# Stage 3 - Economic threshold floor

Verdict: **Fully functional** (source-verified; DR-03 Low). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Authority | One threshold function | `economicThresholdForSpecies(speciesId, control?, cropValue?)` = `economicThresholdPressure({ cropValue, maxYieldLossPct: min(0.18, damage x exposureDays), treatmentCost, efficacy })` | `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies` (322-343); `src/farmbench/engine/pests.ts#economicThresholdPressure` |
| Default control | Cheapest that targets the species | `cheapestControlForSpecies` (deer: repellent 900c, 0.38) | `wildlife.ts` (487-504) |
| Exposure | Bounded window | `min(120, vulnerableToDay - vulnerableFromDay)`; deer = 120 | `wildlife.ts#wildlifeExposureDaysForSpecies` (311-319) |
| Live floor | Damage path honours it | `if (speciesPressure < pressureFloor) continue;` | `wildlife.ts#wildlifeFieldFactor` (520-522) |
| Control command | Below-threshold purchase refused by default | `requireEconomicPayback` true in the tool; `BELOW_ECONOMIC_THRESHOLD` | `wildlife.ts#installWildlifeControl` (727-729); `src/farmbench/tools/registry/wildlife.ts` (115-160) |
| Decision readout | Threshold plus net benefit, acre-scaled | `wildlifeTreatmentDecision` returns threshold, preventable loss and net benefit (per acre and total) | `wildlife.ts#wildlifeTreatmentDecision` (345-409) |

## Trace

The threshold floor is live twice: inside the damage multiplier (below-floor pressure contributes no damage) and inside the control purchase gate. A below-threshold deer observation therefore cannot command a purchase by default, and `get_wildlife_status` publishes the threshold and net benefit per candidate control.

Deer threshold with the default cheapest control: `900 / (100_000 x 0.18 x 0.38) = 0.132`. With the deer fence: `5200 / (100_000 x 0.18 x 0.78) = 0.370`.

## Findings

### DR-03 - Threshold floor makes damage a step function (Low)

- Severity: Low (hidden discontinuity / calibration). Evidence class: source-verified.
- Where: `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` (520-522).
- Why: a pest just below the floor causes exactly zero damage and just above it causes `pressure x 0.045`; the agent sees a cliff rather than a smooth loss curve, and the floor is the *control* break-even, not a biological no-damage band.
- Fix: either document the floor as a decision threshold only and remove it from the damage path (damage proportional to pressure), or apply a soft ramp between the floor and a biological threshold; keep the control gate separate.
- Positive regression: deer pressure 0.12 (< 0.132) causes no damage and no purchase recommendation; 0.14 causes `0.14 x 0.045` damage and a positive net benefit.
- Negative regression: pressure 0 stays exactly zero damage and factor 1.

## Regression scenarios

- Positive: `get_wildlife_status` on a fresh sighting returns per-control thresholds and net benefits consistent with `wildlifeTreatmentDecision`.
- Negative: an unscouted field with no seam returns no recommendations.
