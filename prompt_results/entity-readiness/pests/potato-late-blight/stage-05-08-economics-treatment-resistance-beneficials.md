# Potato late blight — stages 5–8: economics/treatment, loss & quality, resistance, beneficials/wildlife

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon. Runtime: **not re-probed**.

## Stage 5 — Economic threshold and treatment

**Verdict: partially functional.** Threshold live; 4,200¢/acre is advisory, not a ledger charge.

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Threshold formula | `clamp(cost/(cropValue*maxLoss*efficacy),0,1)` | `pests.ts:1022` | source-verified |
| Live use | vertebrate pressure floor | `wildlife.ts:330` | source-verified |
| Spray tool | `spray_field`, phase `M/A/E` | `field-work.ts:352-363` | source-verified |
| Label rate | `LABEL_RATE_EXCEEDED` | `field-work.ts:406-421` | source-verified |
| PHI/REI/buffer | `sprayLegalContextWithBuffer` + `checkStandardSprayBlocks` → `LABEL_VIOLATION` | `work-order-planning.ts:442`, `registry-work-orders.ts:2065-2084` | source-verified |
| Calibration/setup bounds | pressurePsi 15–120, boom 0.3–1.5, water 20–400 | `registry-work-orders.ts:1950-1972` | source-verified |
| Scouting/resistance gate | `sprayThresholdBlock` | `field-work-resistance.ts:120-269` | source-verified |
| Caller efficacy/cost | accepted by decision, ignored by settlement | `pests.ts:981-988`, `:739` | source-verified |

`treatmentCostCentsPerAcre:4200` prices advisory/decision economics only; the actual charge is the product cost.

## Stage 6 — Crop loss and quality

**Verdict: fully functional for potato blight grade/value (source-verified); profile-link weak.**

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Blight pressure → grade/value | `potatoBlightTimingAdjustment` (`sample` ≥0.55, `US No. 2` ≥0.3, protectant path) | `crop-quality.ts:1996-2030` | source-verified |
| Cure/storability | `potatoCureOutcome` consumes `blightPressure` | `crop-quality.ts:913-928` | source-verified |
| Protectant window | −10/+14 days around flowering, pressure ≥0.3 | `crop-completion.ts:1316-1358` | source-verified |
| Every outlet | lot grade/value persisted; downstream reads lot truth | `crop-completion-harvest.ts:1298-1360` | source-verified |
| Profile max loss 0.5 | not consumed by the blight timing curve | `crop-quality.ts:1996-2030` | source-verified (folded into PB-1) |

## Stage 7 — Resistance across seasons

**Verdict: fully functional (source-verified).**

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Constants | trip 2, under-dose 0.15, tank-mix +0.05 | `application-constraints.ts:1794-1824` | source-verified |
| Live | `fieldMoaResistance` over completed sprays incl. prior year | `agronomy.ts:617-726` | source-verified |
| Consumed | `min(0.5, fieldMoaResistance)` in quality; alert at `observe-alerts.ts:2148` | `agronomy.ts:1653` | source-verified |
| `projectResistanceTrajectory` | advisory, no production caller | `pests.ts:1192` | source-verified |

## Stage 8 — Beneficial and wildlife interaction

**Verdict: fully functional (source-verified).**

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| `beneficialSuppression` live | via `cropRelevantBeneficialSuppression` | `beneficials.ts:335`, `agronomy.ts:1655` | source-verified |
| `beneficialFieldFactor` advisory read | scout/release view | `field-work.ts:772`, `beneficials.ts:275` | source-verified |
| `wildlifeFieldFactor` live | trailing factor in quality | `wildlife.ts:506`, `agronomy.ts:1661` | source-verified |
