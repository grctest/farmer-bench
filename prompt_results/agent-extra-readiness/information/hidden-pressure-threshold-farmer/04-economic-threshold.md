# Stage 4 — Economic threshold

## Question

Does `economicThresholdPressure` actually feed a treatment decision?

## Intended contract

`lat.md/precision-agronomy.md#Pest pressure:41-50`: degree days and economic thresholds feed treatment decisions; `lat.md/precision-agronomy.md#Vertebrate pests:59-71` extends this to controls.

## Evidence

- **Source-verified:** `src/farmbench/engine/pests.ts#economicThresholdPressure:642-681` computes `cost / (cropValue × loss × efficacy)`. Live callers: `pests.ts#pestTreatmentDecision:616`, `wildlife.ts#wildlifeTreatmentDecision:332`, and `wildlife.ts#wildlifeFieldFactor:450` (damage floor). So the helper is genuinely consulted, not merely published.
- **Runtime-probed:** helper on `{cropValueCentsPerAcre:100000,maxYieldLossPct:.2,treatmentCost:2600,efficacy:.75}` → `0.17333…`; a deer-fence `wildlifeTreatmentDecision` with observed `deer:1` → `economicThreshold:0.067, treat:true, netBenefit:+72,800`; with `deer:0` → `treat:false, netBenefit:-5,200`.
- **Source-verified, broken gating:** `wildlife.ts#installWildlifeControl:607-609` blocks only if `options.requireEconomicPayback === true && !decision.treat`. The public tool `tools/registry/wildlife.ts:117-122` calls the engine without that option, and returns `economicPaybackAdvisoryOnly:true` (`:658`). The threshold therefore never blocks the real tool purchase.

## Verdict

**Computation works; enforcement is advisory-only.** Finding F1 in [findings-and-fixes.md](findings-and-fixes.md).
