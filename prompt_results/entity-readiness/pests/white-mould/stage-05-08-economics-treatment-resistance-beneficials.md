# White mould — stages 5–8: economics/treatment, loss & quality, resistance, beneficials/wildlife

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon. Runtime: **not re-probed**.

## Stage 5 — Economic threshold and treatment

**Verdict: partially functional.** The threshold helper is live, but the 2,800¢/acre figure is advisory, not a ledger charge.

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| `economicThresholdPressure = clamp(cost/(cropValue*maxLoss*efficacy))` | `preventable=cropValue*maxLoss*efficacy; clamp(cost/preventable,0,1)` | `pests.ts:1022` | source-verified |
| Live use (vertebrate pressure floor) | `economicThresholdForSpecies` → `wildlifeFieldFactor` per-species floor | `wildlife.ts:330`, `wildlife.ts:524` | source-verified |
| Treatment tool exposure | `spray_field` registered, phase `M/A/E` | `field-work.ts:352-363` | source-verified |
| Label rate gate | `LABEL_RATE_EXCEEDED` when rate > label max | `field-work.ts:406-421` | source-verified |
| PHI/REI/plant-back/buffer | `sprayLegalContextWithBuffer` + `checkStandardSprayBlocks`/`checkZoneSprayBlocks` → `LABEL_VIOLATION` | `work-order-planning.ts:442`, `registry-work-orders.ts:2040-2084` | source-verified |
| Calibration/setup bounds | pressurePsi 15–120, boomHeight 0.3–1.5, waterVolume 20–400 → `SPRAYER_SETUP_OUT_OF_BOUNDS` | `registry-work-orders.ts:1950-1972` | source-verified |
| Fresh-scouting gate | `sprayThresholdBlock`: no/stale scouting → `ENABLING_TOOL_REQUIRED`; below threshold → `BELOW_ACTION_THRESHOLD` | `field-work-resistance.ts:120-219` | source-verified |
| Resistance limit | `RESISTANCE_LIMIT` at resistance ≥ 0.9 | `field-work-resistance.ts:256-268` | source-verified |
| Caller-supplied efficacy/cost | `pestTreatmentDecision` accepts `efficacy?`/`treatmentCostCentsPerAcre?`, but settlement (`pestSettlementEconomics`) always uses `profile.treatmentEfficacy`/profile cost | `pests.ts:981-988`, `pests.ts:736-740` | source-verified |

The profile's `treatmentCostCentsPerAcre:2800` is consumed only by advisory/decision economics. The actual spray charges the product price × rate from inventory and posts at operation execution, not a flat 2,800¢/acre. That is arguably correct (the profile cost is a model estimate), but it means the prompt's "charges 2,800¢/acre from state" is **not literally true** (finding WM-6).

## Stage 6 — Crop loss and quality

**Verdict: partially functional.** Loss reaches the lot, but there is no white-mould-specific grade/timing gate.

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Surviving pressure → lot quality | `diseaseFactor` (from `infectionPressure`) multiplies `settledValueFactor` | `crop-completion-harvest.ts:1024`, `:1254-1266` | source-verified |
| Severe outbreak lowers grade | `diseaseGrade = diseaseFactor < 0.92 ? 'US No. 2' : null` → `combinedGrade` → `worstGrade` | `crop-completion-harvest.ts:1028`, `:1170-1176`, `:1337-1355` | source-verified |
| Every sale outlet enforces | lot `grade`/`valueCentsPerUnit` persisted at harvest; downstream `market-sale-paths.ts`, `elevator.ts` read lot truth | committed via `harvestToInventory` `crop-completion-harvest.ts:1298` | source-verified |
| White-mould-specific timing gate | **none** (no analogue of `sclerotiniaTimingGrade`/`fusariumTimingAdjustment`/`potatoBlightTimingAdjustment` for soybean white mould) | `pests.ts:1234-1236` lists only those three | source-verified |
| Profile at settlement | stage `mature` excluded by `susceptibleStages` unless persisted id stamped → default 0.25 | `pests.ts:547-553`, `yield.ts:455` | source-verified (finding WM-3) |

## Stage 7 — Resistance across seasons

**Verdict: fully functional (source-verified).**

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Same-mode trip = 2 | `RESISTANCE_SAME_MODE_TRIP = 2` | `application-constraints.ts:1794` | source-verified |
| Under-dose increment 0.15 | `RESISTANCE_UNDERDOSE_INCREMENT = 0.15` | `application-constraints.ts:1797` | source-verified |
| Tank-mix conflict +0.05 | `if (tankMixConflict) next += 0.05` | `application-constraints.ts:1824` | source-verified |
| Live in agronomy | `fieldMoaResistance` applies `resistanceFactorAfterSpray` over completed sprays incl. prior year | `agronomy.ts:617-726` | source-verified |
| Persists across seasons | `priorYearSpraysByMode` seeds prior-season streak, reset at year boundary | `agronomy.ts:622-669` | source-verified |
| Consumed by settlement/quality | `Math.min(0.5, fieldMoaResistance(...))` in `fieldPestQuality` | `agronomy.ts:1653` | source-verified |
| Consumed by alerts | `fieldMoaResistance` in observe-alerts | `observe-alerts.ts:2148` | source-verified |
| `projectResistanceTrajectory` advisory | no production caller | `pests.ts:1192` | source-verified |

This is per-*mode-of-action*, not per-disease; a soybean white-mould fungicide pass accrues resistance on its fungicide mode exactly like any other. The prompt's "repeated same-mode sprays on soybean persist a real penalty" is satisfied.

## Stage 8 — Beneficial and wildlife interaction

**Verdict: fully functional (source-verified).**

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| `beneficialSuppression` live | `cropRelevantBeneficialSuppression` used via `fieldPestSuppression` in agronomy | `beneficials.ts:335`, `agronomy.ts:1655` | source-verified |
| `beneficialFieldFactor` advisory/read | used in `scout_field` quality read and release view, not settlement | `field-work.ts:772`, `beneficials.ts:275` | source-verified |
| `wildlifeFieldFactor` live | optional trailing factor in `fieldPestQuality` | `wildlife.ts:506`, `agronomy.ts:1661` | source-verified |
| Releases charge & gate | `release_beneficials` checks `INSUFFICIENT_FUNDS` before ledger write | `beneficials.ts:177`, `field-work.ts:1698` | source-verified |

Both interaction helpers feed the same `fieldPestQuality` that white mould's pressure feeds; `beneficialFieldFactor` is correctly an advisory read, not settlement.
