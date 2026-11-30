# Verification — Frost protection, winterisation and burst pipe — current-source re-audit

## Method

Direct reads of `src/farmbench/**` and the two relevant `lat.md/` design docs; no `bun test`, full check chain, live model provider or fixed-seed public-dispatcher probe (no operator authorization). Prior reports were consulted only for finding IDs and probe ideas, never for current status.

Seed **7**, ruleset `standard`, opening: default farm with irrigable fields and cash, horizon **365 days / 1,460 ticks**. Evidence labels: **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/**`, `README.md`, `CHANGELOG.md`; **runtime-probed** = none (no dispatcher probe authorized); **historical** = prior audit folders. No `bun test`, check chain or model provider was run. Runtime **not re-probed**; economic viability is therefore **Not verifiable**.

## Claim re-verification

| ID | Severity | Claim | Result | Evidence class |
|---|---|---|---|---|
| WF-01 | High | Caller-understated acres buy a full-field right at a discounted price | reproduced | source-verified |
| WF-02 | Medium | Setback gate is live but its three distance inputs have no producer | reproduced | source-verified |
| WF-03 | Medium | Missing or expired right at irrigation completion silently no-ops | reproduced | source-verified |
| WF-04 | Medium | Null source recommendation has no reason or enabling tool | reproduced | source-verified |
| WF-05 | Medium | `get_water_status` omits winterisation and burst state | reproduced | source-verified |
| WF-06 | Low | Energy tariff is locked into the right at purchase | reproduced | source-verified |
| WF-07 | Low | Reclaimed-water drought branch is unreachable in the shipped catalog | reproduced | source-verified |
| WF-08 | Low | Advisory-helper and dead-helper prose is stale | reproduced | source-verified |
| WF-09 | Low | Drainage status hardcodes slope while settlement uses field slope | reproduced | source-verified |
| WF-10 | Verdict-level | Economic viability is not verifiable without an authorized probe | reproduced | source-verified |

## Previously claimed gaps that no longer reproduce

| ID | Claim | Result | Evidence class |
|---|---|---|---|
| RESOLVED-1 | `PIPE_BURST_ACTIVE` is an upfront feasibility rejection | resolved — not re-raised | source-verified |
| RESOLVED-2 | `frostGuardActiveOn` is the canonical live guard predicate | resolved — not re-raised | source-verified |
| RESOLVED-3 | `fieldWaterBudgetView` is a live advisory status reader | resolved — not re-raised | source-verified |
| RESOLVED-4 | `applyWinteriseCompletion` is wired at completion | resolved — not re-raised | source-verified |
| RESOLVED-5 | Capacity clamp is disclosed, not silent | resolved — not re-raised | source-verified |
| RESOLVED-6 | Caller tariff and capacity overrides are guarded | resolved — not re-raised | source-verified |

## Source symbols checked

`catalog/water.ts#loadWaterCatalog/#parseWaterCatalog/#waterSourceById/#waterSourceReliableFlowLpm/#waterSourceDroughtAvailability/#waterSourceCostCents/#waterSourceDailyCapacityLpm/#selectWaterSource`; `engine/water-rights.ts#ensureFieldWater/#acquireWaterRight/#wellCapacityMm/#droughtSeverityForState/#checkIrrigationFeasibility/#irrigationVolumeLitres/#irrigationEnergyKwh/#irrigationEnergyCostCents/#IRRIGATION_STAGE_WEIGHTS/#irrigationStageWeight/#irrigationWindowAdvice/#pivotUniformityFactor/#winterisationStatus/#burstPipeOutcome/#applyBurstToField/#burstActive/#clearBurstFromField/#pipeBurstIrrigationGate/#applyWinteriseCompletion/#frostPlantingGate/#frostProtectionOutcome/#fieldWaterSetbackCheck/#applyIrrigateCompletion/#frostGuardActiveOn/#fieldWaterBudgetView`; `tools/registry/water.ts#get_water_status/#buy_water_right`; `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`; `tools/registry/infrastructure.ts#get_winterisation_status/#repair_burst_pipe/#get_drainage_status`; `engine/scoring.ts#sensorCapitalCents/#waterRightCapitalCents`.

## What source reads can and cannot prove

Source reads prove pricing formulas, gate structure, single-posting paths and the presence/absence of callers. They cannot prove that a dispatcher path succeeds at runtime, that a 365-day season reaches terminal state, or that this entity is profitable. Those claims remain **not re-probed** and economic viability remains **Not verifiable**.

## Renewal verification

Renewal date 2026-11-30. Verified by direct `grep`/read of current `src/farmbench/**` for the exact symbols cited in the prompt "Current implementation notes (post-remediation)" and in the stage renewal paragraphs; the `lat.md/` implementation map was used only for orientation. No live model provider, dispatcher probe, `bun test`, check chain or full test suite was run, so nothing here is runtime-probed. Prior artifacts remain labelled committed-artifact/historical.

Exact source reads used (direct `src/farmbench/**` reads, this renewal): `catalog/water.ts#selectWaterSource`, `tools/registry/water.ts#buy_water_right`, `tools/registry/water.ts#buy_water_right (caller acres understated)`, `water-rights.ts#acquireWaterRight`, `water-rights.ts#checkIrrigationFeasibility / #pipeBurstIrrigationGate`, `community.ts#waterSetbackGate`, `catalog/water.ts#selectWaterSource / #waterSourceDroughtAvailability`, `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`.
