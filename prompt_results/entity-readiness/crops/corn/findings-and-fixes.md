# Findings and fixes - corn

Severity ladder: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

No Critical or High finding was established from source. Five Medium/Low findings follow.

---

## CR-F01 - Green-snap loss is defined but never consumed

- **Severity**: Medium
- **Location**: `src/farmbench/engine/timing-curves.ts:266` (`greenSnapFactor`); stage key in `src/farmbench/engine/yield.ts` water-stress mapping (`waterStressStageFor`, `:249-291`) and the agronomy wind path `src/farmbench/engine/agronomy.ts:1681,1751`.
- **What the prompt claims**: stage 4 lists green snap at V8-V12 (`greenSnapFactor`) among the bad-season losses that must actually price corn.
- **What current source does**: `greenSnapFactor(windKmh, vegetative)` returns 1 below 90 km/h or outside the vegetative stage and `max(0.6, 1 - (wind-90)/300)` above it. A repository-wide search finds only the definition plus `scripts/calibration-report.ts` (import at `:84`, use at `:633`). No engine module imports it; the agronomy pass prices wind lodging through `lodgingPercentFromWeather`/`lodgingStressFactor` and hail through `hailDamageFactor`, but never green snap. The `crops.md` design doc does not mention green snap at all, so this is not a documented advisory helper.
- **Why it matters**: a severe V8-V12 windstorm cannot damage a corn stand. The benchmark advertises the mechanic in its own prompt and calibration tooling while the game loop ignores it, so an agent is punished/credited by weather without that channel existing.
- **Exact fix**: in `src/farmbench/engine/agronomy.ts`, where `lodgingPct` and `physicalQuality` are computed (`:1681,1732-1767`), fold `greenSnapFactor(localWeather.windMs * 3.6, stage === 'vegetative')` into the stand's daily quality product (or into `physicalQuality`), and record the loss in the stand telemetry. Alternatively delete the helper and remove the claim from the prompt/calibration report - but the prompt asks for the mechanic, so wiring is the intended fix. Add a unit test asserting a 120 km/h wind at `vegetative` reduces quality and a 60 km/h wind does not.
- **Positive regression scenario**: plant corn, drive a wind event of 120 km/h during V8-V12, assert `cumulativeQuality` and harvested yield are lower than an identical no-wind run and a `GREEN_SNAP` telemetry field is present.
- **Negative regression scenario**: same wind at `flowering`/`mature` or below 90 km/h leaves quality unchanged (`greenSnapFactor` returns 1).
- **Re-verified**: `src/farmbench/engine/timing-curves.ts:266` (source-verified). The only other reference is the calibration script (`scripts/calibration-report.ts:79` import, `:628` use), so no production loop consumes it.

---

## CR-F02 - Two variety registries disagree and the guide hides accepted varieties

- **Severity**: Medium
- **Location**: `src/farmbench/engine/varieties.ts:30-70` (`VARIETIES`; `corn_early_95rm` has `cropId: 'corn_early'` at `:43-44`); `src/farmbench/catalog/data/varieties/varieties.json:5-19` (`corn_early_95rm` and `corn_full_110rm` both `crop_id: "corn"`); acceptance in `src/farmbench/tools/registry-work-order-planting.ts:694-740`; publication in `src/farmbench/tools/registry/observability.ts:1767-1770`; trait resolution in `src/farmbench/engine/crop-completion.ts:415-427` (`resolveVarietyTraits` maps `corn_early`->`corn`).
- **What the prompt claims**: stage 1 requires `corn-95rm`/`corn-105rm`/`corn-115rm` and `corn_early_95rm` to be distinct choices rather than aliases.
- **What current source does**: there are two independent registries. The engine list owns `corn-95rm`, `corn-105rm`, `corn-115rm` (crop `corn`) and `corn_early_95rm` (crop `corn_early`). The catalog list owns `corn_early_95rm` and `corn_full_110rm` under crop `corn`. `plant_field` accepts either registry (catalog variety rows get `yield_potential_pct` and a maturity offset at `registry-work-order-planting.ts:733-740`), but `get_crop_guide` lists only `varietiesForCrop(catalogCrop.id)`, i.e. the engine list, so `corn_full_110rm` is a legal but undiscoverable choice and `corn_early_95rm` appears to belong to `corn_early` only in the guide. The planting seedbed cold-tolerance read (`registry-work-order-planting.ts:1795-1802`) resolves the variety from the engine list only, so a catalog-only variety gets `coldTolerance: 0` even though `resolveVarietyTraits` at completion knows the catalog row.
- **Why it matters**: variety choice is a core corn decision (maturity, yield, cold tolerance, seed cost). The agent's discovery surface disagrees with the action surface, and one id denotes two different crops depending on which registry is consulted.
- **Exact fix**: make one authority. Either (a) merge `catalog/data/varieties/varieties.json` into `varietiesForCrop` (or have `varietiesForCrop` read the catalog for rows with no engine counterpart) and resolve cold tolerance through `resolveVarietyTraits` in the seedbed assessment; or (b) delete the catalog-only rows and keep the engine list as the single registry. Whichever is chosen, `get_crop_guide` must list exactly the set `plant_field` accepts for that crop.
- **Positive regression scenario**: `get_crop_guide {crop: 'corn'}` returns every variety id that `plant_field {crop: 'corn', variety: <id>}` accepts, and `corn_early_95rm` resolves to one crop owner consistently in guide, planting and `resolveVarietyTraits`.
- **Negative regression scenario**: an unknown variety id still returns `UNKNOWN_VARIETY` with the available list; `corn_early` planting is unchanged.
- **Re-verified**: `src/farmbench/engine/varieties.ts:30-74` (`corn_early_95rm` still `cropId: 'corn_early'`) vs `src/farmbench/catalog/data/varieties/varieties.json:5-23` (both rows `crop_id: "corn"`); `get_crop_guide` still lists only `varietiesForCrop` at `src/farmbench/tools/registry/observability.ts:1767` (source-verified).

---

## CR-F03 - `moistureDiscountCents` is preview-only, not a settlement input

- **Severity**: Low
- **Location**: `src/farmbench/engine/harvest.ts:300-325` (`moistureDiscountCents`); published at `src/farmbench/engine/observe-views.ts:853` and annotated preview-only at `src/farmbench/tools/registry/observability.ts:1930`; actual cash dockage at `src/farmbench/tools/registry/markets-tool-sell-spot.ts:508-552` using `elevator.ts:209` (`elevatorDryingFeeCents`) and `elevator.ts:251` (`elevatorScaleShrink`).
- **What the prompt claims**: stage 8 asks to verify `moistureDiscountCents` is "consumed at settlement and published in `get_field_status`".
- **What current source does**: it is published (field status and harvest report preview) but nothing settles it. The sale path computes its own drying fee (4-8 c/bu/point midpoint) and scale shrink (1.3-1.4%/point midpoint) from the grain-handling profile. The tool output explicitly says the preview is per-point only and the cash dockage comes from the elevator terms and scale ticket.
- **Why it matters**: the prompt's mental model (one discount helper settling cash) does not match the engine. That is acceptable economics - the elevator path is the real authority - but an auditor or agent reading the prompt would look for a settlement caller that does not exist, and the two formulas can disagree in magnitude.
- **Exact fix**: no engine change is required if the elevator terms are intended. Update the prompt/lat docs to describe `moistureDiscountCents` as a preview and point settlement at `elevatorDryingFeeCents`/`elevatorScaleShrink`. If unification is wanted, have `moistureDiscountCents` delegate to the same elevator fee/shrink helpers and publish the result on the sale ticket.
- **Positive regression scenario**: a 22% corn lot sells at the elevator and the ticket's drying fee + shrink equal the published elevator terms for the profile; the field-status preview differs from the ticket but is labelled preview.
- **Negative regression scenario**: a 14% dry lot pays zero drying fee and zero shrink, and its preview is zero.
- **Re-verified**: defined at `src/farmbench/engine/harvest.ts:300`; consumers are preview/report views only (`src/farmbench/engine/observe-views.ts:853`, `src/farmbench/tools/registry/logistics.ts:2081`) with the preview-only note at `src/farmbench/tools/registry/observability.ts:1930`; actual settlement reads elevator buyer terms (`src/farmbench/engine/elevator.ts:636`) (source-verified).

---

## CR-F04 - Realized corn test weight is 54-60 lb/bu around a published 56

- **Severity**: Low
- **Location**: `src/farmbench/engine/crop-quality.ts:2733` (`grainTestWeightBand`: `derived = base - 2 + quality * 6`); published band `src/farmbench/catalog/data/grain-handling.json:23` (min 56, max 56); top-grade floor `crop-quality.ts:2677-2680`.
- **What the prompt claims**: stage 9 requires a "56 lb/bu test weight".
- **What current source does**: the catalog value (56) is read as the midpoint, then the realized measurement is derived across 54-60 lb/bu by stand quality. At full quality a corn lot measures 60 lb/bu - physically implausible and 4 lb above the catalog - while at low quality it falls below the 56 floor. The handling profile itself notes the 56 is a reference, not a calibrated grade rule.
- **Why it matters**: the published handling fact and the realized measurement disagree, and the high end can never be reached by real corn. Grade is mostly unaffected (the top-grade floor for corn is 56, so anything >= 56 is US No. 1), but the number is shown to the agent and used in lot records.
- **Exact fix**: in `src/farmbench/engine/crop-quality.ts#grainTestWeightBand`, derive symmetrically around the published value and clamp to its max (e.g., `base - 2 + quality * 2` for a 54-56 band), or publish a real min/max band and use it directly.
- **Positive regression scenario**: quality 1.0 yields exactly the catalog max (56), quality 0 yields the lower band, and a poor stand still grades `light test weight` only below the published minimum.
- **Negative regression scenario**: sorghum's calibrated 56 band and oilseed weight bands are unchanged.
- **Re-verified**: `src/farmbench/engine/crop-quality.ts:2698-2748`, derived value at `:2733` (source-verified). Sorghum now clamps to its published band; corn still derives 54-60 lb/bu from the 56 midpoint.

---

## CR-F05 - Corn's 0.955 final-stand fraction is published but economically inert

- **Severity**: Low
- **Location**: `src/farmbench/engine/crop-completion.ts:1006-1010` (`finalStandFraction` applied only to canola); `src/farmbench/catalog/seed-populations.ts:253-259` (used only for band acceptance/display); `src/farmbench/tools/registry/observability.ts:1741-1743` (published in the guide); `src/farmbench/catalog/data/crops/corn.json:39`.
- **What the prompt claims**: stage 6 treats "33,500 seeds/ac with a 0.955 final-stand fraction" as corn's planting standard.
- **What current source does**: corn's realized stand population is `populationFactor x (1 - seedError) x transplant/health terms`; the 0.955 emergence survival is not applied. Canola's catalog final-stand fraction *is* applied as a yield haircut. So the same catalog concept is priced for one crop and display-only for corn.
- **Why it matters**: if 0.955 represents unavoidable field emergence loss, corn yield is overstated by up to 4.5% at full germination; if it is already represented by the separate seed-quality/crusting channels, then applying it would double count. Either way the inconsistency is hidden state, not a deliberate documented choice.
- **Exact fix**: decide one owner. Either apply `typical_final_stand_fraction` in `crop-completion.ts` for corn (and any crop not already modelling emergence mortality), or document at `seed-populations.ts:253` that it is an advisory band value and remove the implication from the guide. Add a unit test pinning the chosen behaviour.
- **Positive regression scenario**: planting 33,500 seeds/ac at warm soil yields a stand consistent with the chosen rule (31,992 plants/ac if the fraction is applied), and the replant trigger uses that same population.
- **Negative regression scenario**: canola's existing 0.65 haircut is unchanged, and a crusting event still reduces the stand independently.
- **Re-verified**: `src/farmbench/engine/crop-completion.ts:1006-1010` still applies `finalStandFraction` only when `crop.id === 'canola'` (source-verified).

---

## Prior-audit items re-checked

- **"`applyCombineLoss` is not a symbol"** (older corn README): **Resolved.** `applyCombineLoss` now exists at `src/farmbench/engine/machinery-system.ts:1449` and is consumed at `:669`; the harvest lot is stamped `combineLossApplied: true` at `crop-completion-harvest.ts:1324` so it is charged once.
- **"advisory-only legacy stress-helper"**: **Resolved for `waterStressKyDiagnostics`** - it is called from `observe-alerts.ts:1472`, `observe-views.ts:2441` and `observability.ts:906`. The legacy `waterStressFactor` remains advisory by explicit documentation (`yield.ts:88-99`, `timing-curves.ts:1164-1175`), which is not a regression.
- **CR-08 (published magnitudes carry `confidence: low`)**: **Still open** - `corn.json:73-102` marks calendar, GDD, seeding, yield, economics and nitrogen provenance `low`. This audit keeps every magnitude labelled provisional.

## Enhancement pass summary

Re-verified against current source; no runtime probe was performed.

| ID | Disposition | Evidence |
|---|---|---|
| CR-F01 | Confirmed | `timing-curves.ts:266`; no production caller |
| CR-F02 | Confirmed | `varieties.ts:30-74`; `varieties.json:5-23`; `observability.ts:1767` |
| CR-F03 | Confirmed | `harvest.ts:300`; preview-only at `observability.ts:1930` |
| CR-F04 | Confirmed | `crop-quality.ts:2698-2748` (derived `:2733`) |
| CR-F05 | Confirmed | `crop-completion.ts:1006-1010` |

Counts: 5 confirmed, 0 corrected, 0 invalidated, 0 new. The overall verdict is unchanged (Partially functional).

Fixes reviewed: all five proposed fixes remain valid as written. CR-F05 shares its target branch with corn-early F-04 and must be applied once in `crop-completion.ts` (canola's 0.65 must not be double-applied); CR-F01 shares its helper with corn-early NEW-01.
