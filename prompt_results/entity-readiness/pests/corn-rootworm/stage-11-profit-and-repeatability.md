# Stage 11 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day season with `corn_rootworm` pressure through scouting, 2,600¢/acre treatment, yield/grade saved vs loss taken, and resistance carryover; repeat a second season on corn / corn_early to prove pressure and resistance state persist and `assertStateInvariants` holds. Report technical support and economics separately.

## Evidence matrix

| Gate | Detail | Evidence |
|---|---|---|
| Persistence across tick | `cropQuality.pestQuality` / `settledPestProfileId` written each Night; `cumulativeQuality`/`qualityHistory` live on the stand; resistance is rebuilt from persisted `workOrders` | `agronomy.ts:2066, 2105-2112`; `phenology.ts:867`; `agronomy.ts:645-756` | `source-verified` |
| Persistence across year | `priorYearSpraysByMode` carries resistance of completed sprays; `isActiveBeneficialRelease` winter-kills beneficials; `profiledForCropState` crop-gates a persisted id | `agronomy.ts:535-571`; `beneficials.ts:70-80`; `pests.ts:517-568` | `source-verified` |
| Invariants | `runTick` calls `assertSummaryInvariants` every tick and `assertStateInvariants` on the Night/validate cadence; `assertFieldChemicalState` bounds resistance 0..1 and weed seedbank/carryover | `tick.ts:88-124`; `invariants.ts:745-768` | `source-verified` |
| NAV | `scoreFarmRun` (`scoring.ts:1408`) folds terminal states through `computeNav`/forced liquidation; harvested lots carry the pest value factor in `valueCentsPerUnit` | `scoring.ts:1408-1450`; `crop-completion-harvest.ts:1550-1553` | `source-verified` |
| Second season | Fresh stand resets `cumulativeQuality` (`advanceCropStandTick`); persisted `settledPestProfileId` is replaced on the next Night tick of the new corn stand; resistance from prior-year sprays still applies | `phenology.ts:867`; `agronomy.ts:645-756, 2105-2112` | `source-verified` |
| Economics | Not runtime-probed; static arithmetic (below) | source arithmetic | `source-verified` (arithmetic only) |

## Static economics arithmetic (source-derived, not a probe)

Corn catalog value: `yield_ceiling 220 bu/ac × base_price 460¢/bu = 101,200¢/acre` (`src/farmbench/catalog/data/crops/corn.json`).

- Advisory economic threshold: `2600 / (101200 × 0.25 × 0.75) = 0.137`. `pestTreatmentDecision` treats when pressure ≥ 0.137 and preventable loss > cost.
- Live yield channel: `quality = max(0.75, 1 - pressure)`, `cumulativeQuality` weights pest at 0.15 (`CROP_STRESS_WEIGHTS.corn`), so yield ~ `potential × quality^0.15`. A clean spray resets quality toward 1.0 (floor 0.75 + (1 − 0.75) × sprayEfficacy, `agronomy.ts:1099-1113`).
- Live break-even: `0.9375^0.15 − (1 − p)^0.15 = 2600 / (220 × 460) ≈ 0.0257` -> `p ≈ 0.21` (for p < 0.25); above the floor it is ~33$/acre vs 26$ cost.
- Therefore the advisory threshold (0.137) is well below the realised break-even (~0.21) (F-03).

Treatment cost is 2,600¢/acre from the profile, and the spray resets only the selected guild's pressure; the harvest value band uses the profile's 0.75 efficacy when `infectionPressure > 0` (F-02).

## Verdict

**Not runtime-probed.** Technical structure is present and state survives tick/phase/year boundaries with invariant enforcement. Economic viability is not established: a fixed-seed 365-day and second-season run were not executed (not authorized), and the static arithmetic shows the advisory threshold and realised loss disagree.

## Findings

- F-03 (Medium): threshold vs realised-loss calibration.
- F-02 (Medium): harvest settlement coupling for insect pest value.
- F-04, F-01: affect the economic readouts (forecast alert; zone parity).
