# Fusarium head blight — stages 5–8: economics/treatment, loss & quality, resistance, beneficials/wildlife

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon. Runtime: **not re-probed**.

## Stage 5 — Economic threshold and treatment

**Verdict: partially functional.** Threshold live; 2,400¢/acre is advisory, not a ledger charge.

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Threshold formula | `clamp(cost/(cropValue*maxLoss*efficacy),0,1)` | `pests.ts:1022` | source-verified |
| Live use | vertebrate pressure floor via `economicThresholdForSpecies` | `wildlife.ts:330` | source-verified |
| Spray tool | `spray_field`, phase `M/A/E` | `field-work.ts:352-363` | source-verified |
| Label rate | `LABEL_RATE_EXCEEDED` | `field-work.ts:406-421` | source-verified |
| PHI/REI/buffer | `sprayLegalContextWithBuffer` + `checkStandardSprayBlocks` → `LABEL_VIOLATION` | `work-order-planning.ts:442`, `registry-work-orders.ts:2065-2084` | source-verified |
| Scouting/resistance gate | `sprayThresholdBlock` | `field-work-resistance.ts:120-269` | source-verified |
| Caller efficacy/cost | accepted by `pestTreatmentDecision` but ignored by settlement | `pests.ts:981-988`, `:739` | source-verified |

The profile `treatmentCostCentsPerAcre:2400` feeds advisory/decision economics only; the spray charges the actual product cost. "Charges 2,400¢/acre from state" is not literally implemented (documentation mismatch, same class as WM-6).

## Stage 6 — Crop loss and quality

**Verdict: partially functional.**

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Pressure → value factor | `fusariumTimingAdjustment` → `diseaseFactor` → `settledValueFactor` | `crop-quality.ts:1964`, `crop-completion-harvest.ts:971`, `:1254-1266` | source-verified |
| Severe outbreak lowers grade | `sample` at ≥0.5, `US No. 3` at ≥0.25 | `crop-quality.ts:1979-1987` | source-verified |
| Malting rejection (barley) | `fusariumRejected` forces `maltingGrade='feed'`, `maltingFactor≤0.7` | `crop-completion-harvest.ts:1075-1078`, `:1330` | source-verified |
| Mycotoxin floor at sale/observation | `effectiveGradeForLot` passes state-derived floor from `donRiskPct` | `crop-quality.ts:2641-2662`, `drying.ts:1153-1157` | source-verified |
| Winter wheat mycotoxin | not stamped → floor not raised | `crop-completion-harvest.ts:973` | source-verified (FB-1) |
| Profile's 0.3 max loss | not consumed by the curve | `crop-quality.ts:1973-1988` | source-verified (FB-3) |

## Stage 7 — Resistance across seasons

**Verdict: fully functional (source-verified).** Same generic mechanism as every crop.

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Constants | trip 2, under-dose 0.15, tank-mix +0.05 | `application-constraints.ts:1794-1824` | source-verified |
| Live in agronomy | `fieldMoaResistance` over completed sprays incl. prior year | `agronomy.ts:617-726` | source-verified |
| Consumed | `min(0.5, fieldMoaResistance)` in `fieldPestQuality`; alerts at `observe-alerts.ts:2148` | `agronomy.ts:1653` | source-verified |
| `projectResistanceTrajectory` | advisory, no production caller | `pests.ts:1192` | source-verified |

Resistance is per mode-of-action; wheat/barley fungicide repeats accrue it like any crop.

## Stage 8 — Beneficial and wildlife interaction

**Verdict: fully functional (source-verified).**

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| `beneficialSuppression` live | via `cropRelevantBeneficialSuppression`→`fieldPestSuppression` | `beneficials.ts:335`, `agronomy.ts:1655` | source-verified |
| `beneficialFieldFactor` advisory read | scout/release view only | `field-work.ts:772`, `beneficials.ts:275` | source-verified |
| `wildlifeFieldFactor` live | trailing factor in `fieldPestQuality` | `wildlife.ts:506`, `agronomy.ts:1661` | source-verified |

Both feed the same `fieldPestQuality` that fusarium pressure feeds.
