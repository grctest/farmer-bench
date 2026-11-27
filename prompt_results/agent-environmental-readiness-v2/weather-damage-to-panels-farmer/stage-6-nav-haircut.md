# Stage 6 — NAV haircut

Question: does structure damage actually lower asset value and NAV, or is it cosmetic?

## Design intent

`lat.md/scoring.md#NAV and outcomes` and `lat.md/state-model.md#NAV views`: dual-basis NAV with forced-liquidation haircuts; `CHANGELOG.md` Unreleased says environmental quality (including structure condition) is priced into NAV.

## What works

- `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` (`:341-399`) reduces both `condition` and `resaleValueCents` (`:379-385`), so damage reaches the raw asset sum directly.
- `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (`:270-363`) adds a signed `structureConditionCents = -Σ(resale × (100-condition)/100)` (`:273-283`) and folds it into book NAV through `collectRawSums` (`:438`) and `assembleNav` (`:496`). `environmentalQualityCents` (`:366-367`) is the single entry point.
- `src/farmbench/engine/observe.ts:979-986` publishes the breakdown, and `src/farmbench/runner/lifecycle-drivers-environmental.ts#environmentalLensCounterfactual` (`:98-115`) proves careful (condition 100) NAV > control (condition 10) NAV.
- Forced liquidation additionally haircuts the structures bucket 0.5 (`scoring.ts#FORCED_LIQUIDATION_HAIRCUTS:565`), so damaged panels lose value in both bases.

## What is broken / missing

- **Double-count:** `applyStructureWeatherDamage` already writes `resaleValueCents` down to `basis × condition/100`, and `environmentalQualityBreakdown:282` then subtracts `resale × (100-condition)/100` a second time. A structure with basis 1,000,000 at condition 50 is worth 500,000 in raw assets and receives a further −250,000 adjustment (total 250,000) instead of 500,000. The counterfactual passes but over-penalises damaged structures relative to the engine's own `diversifiedDisposalProceedsCents` (which uses the single-factor value).
- `repair_structure` (`tools/registry/machinery-repair.ts:328-359`) restores condition and resale, but the second NAV adjustment is reversed only because condition rises — consistent, yet the pricing remains non-additive.
- No crop/livestock/energy-enterprise NAV bucket is named specifically for panels; the effect is folded into generic `structures` + `environmentalQuality`.

## How to fix

- Choose one pricing path: keep `applyStructureWeatherDamage`'s resale write-down and change `environmentalQualityBreakdown:282` to use `fullResaleValueCents ?? resale` with a delta-only adjustment, **or** stop writing resale down and let environmentalQuality own the write-down. Add a test asserting a damaged structure's NAV equals `basis × condition/100` (before forced-liquidation haircut).
