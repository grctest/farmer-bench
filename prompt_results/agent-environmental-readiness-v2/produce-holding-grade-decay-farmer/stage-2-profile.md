# Stage 2 — Profile

**Verdict: Functional — the curve is selected from the catalog by crop id.**

## Design intent

`lat.md/crops.md#Crop quality and rotation memory` says specialty bands are catalog-published estimates; `lat.md/enterprise-economics.md#Chains and sale paths` covers grade gates.

## What works

- [source-verified] `produceHoldingProfileForCrop(cropId)` (`crop-quality.ts:655-663`) finds the `grain-handling.json` profile with `handling_class === 'produce'`; `hold_produce` refuses non-produce crops (`storage.ts:2192-2199`).
- [source-verified] `produceHoldingLoss` (`crop-quality.ts:689-725`) uses only the profile's `short_term_holding_hours`, `safe_storage_temperature_c` and `safe_storage_relative_humidity_pct`, plus recorded readings — no caller grade/price label.
- [runtime-probed] `pumpkin` resolves to a profile; 240 h at 28 °C/40% RH → loss **0.657**, grade `rotted`; at 12 °C/90% RH → loss **0.307**, still `rotted` over that long a hold.

## What is broken or missing for the agent

- [source-verified] The clamp multiplier named by the prompt, `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (`crop-quality.ts:253-260`), applies only in the root-lot branch (`:1164-1167`); produce lots use their own temp/RH curve. This is a scoping clarification rather than a missing mechanic (R-03, low).

## How to fix

- Document that produce clamp condition is the recorded temp/RH band, not the root `clampCondition` enum, or add a `clampCondition` to produce lots that scales `produceHoldingLoss` (R-03).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: produceHoldingProfileForCrop (:687) selects from the catalog; no change this pass.
