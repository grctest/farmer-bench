# Verification

Re-derived on 2026-12-28 against the current `src/` and `lat.md/` tree with fixed-seed probes. No live model provider was called. Probes ran in-process with `bun` (seed `1`) using `createRun`, `createSession` and `invokeTool` from `src/farmbench/engine/facade.ts` and `src/farmbench/runner/dispatcher.ts`, plus the pure engine seams named below.

## 1. Source anchor verification

| Anchor | File | Symbol present | Used by live path | Evidence |
|---|---|---|---|---|
| `src/farmbench/engine/soil.ts#nutrientSufficiency` | yes | yes | `applyCropNutrientUptake`, `nutrientUptakeProfile` | source-verified |
| `src/farmbench/engine/soil.ts#phQualityFactor` | yes | yes | `agronomy.ts` daily quality, observation | source-verified |
| `src/farmbench/engine/soil.ts#applyNutrients` | yes | yes | `applyFertilizerWorkOrder` (whole-field) | source-verified |
| `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes` | yes | yes | `applyCropNutrientUptake`, `nutrientUptakeProfile` | source-verified |
| `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake` | yes | yes | `nutrientDemandForGddInterval` | source-verified |
| `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` | yes | yes | `createAgronomySystem` (field-level) | source-verified |
| `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` | yes | yes | `applyFertilizerWorkOrder`, `applyFertilizerToZones` | source-verified |
| `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication` | yes | yes | `nitrogenRetentionEfficacyForOrder` | source-verified |
| `src/farmbench/engine/yield.ts#yieldPotential` | yes | yes | harvest completion | source-verified |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | observation tool | source-verified |
| `src/farmbench/engine/soil.ts#nitrateLeachingKgHa` | yes | yes | `updateSoilWithFlux` | source-verified |
| `src/farmbench/engine/nutrient-demand.ts#nutrientUptakeProfile` | yes | yes | `get_nutrient_status`, `observe-alerts` | source-verified |
| `src/farmbench/engine/nutrient-demand.ts#nutrientSufficiencyBand` | yes | yes | `get_nutrient_status`, `observe-alerts` | source-verified |

`lat.md` references used: `crops.md#Nutrients and fertilizer`, `crops.md#Soil`, `crops.md#Yield and harvest`, `nutrient-herd-detail.md#Uptake shapes`, `nutrient-herd-detail.md#Timing and retention`, `precision-agronomy.md#Variable rate`, `precision-agronomy.md#Soil testing`, `enterprise-economics.md#Chains and sale paths`, `tool-domains.md#Schema fallbacks`, `tool-domains.md#Work-order tools`, `tool-catalog.md#Observation and memory`. All resolve.

## 2. Runtime probes

### P1 — Orientation (seed 1, day 1)

- `createRun({seed:'1'})` field `F-001`: 40 ac, loam, OM 4.2, water 140/200/80, temp 10, `nitrogenKgHa:95` (`nitrate 55`, `ammonium 40`), `phosphorusKgHa:38`, `potassiumKgHa:200`, `ph:6.5`; zones `Z-01`/`Z-02` (20 ac) with `zoneSoils` N 95, P 4.438 / 3.089, K 23.36 / 16.26, pH 6.5.
- `get_field_status`: row key list ends `...limeStatus,...zoneCount,headlandAcres,zones,...`; `soil` = `{texture, organicMatterPct, nitrogenKgHa, phosphorusKgHa, potassiumKgHa, ph}`; `zones` = `[{zoneId:'Z-01',acres:20,cropId:null,stage:null,yieldPotentialPct:113}, {...87}]`. No sufficiency band, no pH quality, no zone soil.
- `get_nutrient_status`: `sufficiency: {nitrogen:'adequate', phosphorus:'adequate', potassium:'adequate', limitingNutrient:null}`; no `profile` (no stand).
- `get_observation` field row includes `soilNitrateKgHa:55`, `soilAmmoniumKgHa:40`, `activeOrganicNKgHa:3750`, `nutrientAdvice` (`soilNitrogenLbPerAcre`, ..., `soilPh:6.5`, `phOptimalBand`, `sufficiency:null`); `zones` = `[{id, displayName, acres, weightSharePct}]`.
- `get_zone_detail {fieldId:'F-001', zoneId:'Z-01'}`: `{fieldId, zoneId, acres, cropId, stage, yieldPotentialPct, pestLevel, diseaseLevel, lastScouted, progress, prescriptions, grid, cells}` — no soil.

### P2 — Product ordering / fleet prerequisites (seed 1)

- `order_input {product:'fertilizer-n', quantity:5000}` → `PARTIAL_FILL`, `fulfilledQuantity:4500`, `amountCents:222750` (55¢/lb × 4500, 10 % standing discount), `dueDay:2`.
- `order_input {product:'fertilizer-p2o5', quantity:3000}` → `PARTIAL_FILL`, `fulfilledQuantity:2712`.
- `buy_machine {equipmentId:'lime_capable_spreader', used:true}` → OK `{machineId:'M-1', purchaseCostCents:1260000, condition:58, delivered:true}`.
- `configure_machine` before `unlay_machine` → `MACHINE_LAID_UP` (whole fleet starts laid up; `isFreezingSeason` re-lays up idle machines nightly while `day ≤ 45 || day ≥ 330`; probe: after unlay, next day `laidUp:true, layUpThroughYearIndex:1`).
- `unlay_machine {machineId:'M-1'}` → OK (8,500¢); tractor unlay → OK; then `configure_machine {machineId:'row_crop_tractor_150', attachmentId:'M-1', operation:'fertilize'}` → OK.

### P3 — Beta uptake and full-season sufficiency (engine seam, seed-1 opening soil)

- `cropUptakeShapes('corn')` = N `(3.5,2.5)` peak 0.625 · P `(4,2)` peak 0.750 · K `(3,4)` peak 0.400; N CDF at 0.25 / 0.50 / 0.75 = 0.044 / 0.330 / 0.791.
- `cropUptakeBaseline('corn')` = 200 bu/ac target, N 258 kg/ha, P₂O₅ 112, K₂O 224.
- 100-step season (`applyCropNutrientUptake`, `phQualityFactor`, corn sensitivity [0.22,0.20,0.17,0.15,0.13,0.13]):

| Soil case | mean nutrientQ | cumulativeQuality | yield bu/ac |
|---|---|---|---|
| baseline N 95 / P 38 / K 200 / pH 6.5 | 0.522 | 0.878 | 175.6 |
| N-rich 250 | 0.820 | 0.961 | 192.2 |
| N-poor 10 | 0.240 | 0.752 | 150.4 |
| pH 5.0 | 0.365 | 0.818 | 163.5 |
| pH 8.0 | 0.365 | 0.818 | 163.5 |
| P 1.0 | 0.269 | 0.769 | 153.8 |
| K 2.0 | 0.087 | 0.613 | 122.7 |
| all-low | 0.087 | 0.613 | 122.7 |

- Depletion: baseline N hit 0 by ~52 % of thermal time; the next `applyCropNutrientUptake` threw `RangeError: soil nitrogen or physical pools are invalid` because `ammoniumNitrogenKgHa` was `-6.39e-14` (probe clamps to continue the sweep; the unpatched engine throws).
- Corn harvest export at 200 bu/ac: N 201.75, P 39.13, K 55.83 kg/ha.

### P4 — Pre-plant sufficiency surfacing (seed 1, mutated state)

- Field soil set to N 10 / P 1 / K 2 / pH 4.8 (no stand): `get_nutrient_status` → all three `adequate`, `limitingNutrient:null`, no profile. With `cropId:'corn'` → `nitrogenRecommendationLbAc:148` but still all `adequate`.
- `get_observation` → `ph:4.8`, `soilNitrate:5`, `nutrientAdvice.sufficiency` absent.

### P5 — Fertilize order lifecycle (seed 1)

- Order while fleet laid up: `fertilise_field {fieldId:'F-001', productId:'fertilizer-n', rate_lb_ac:100, acres:40}` → `QUEUED`, `pausedReason:'phase_capacity'`, `enablingTool:'activate_work_order'`.
- `activate_work_order {workOrderId:'WO-001', machineId:'row_crop_tractor_150', operatorId:'W-owner'}` while queued → `OK {alreadyScheduled:true}` (no binding).
- After unlay + configure and advancing: order binds (`active`, machine `row_crop_tractor_150`, operator `W-owner`); in the freezing season it can then pause `paused_operator` with `reason:'MACHINE_LAID_UP'` if not finished in one day.
- With the fleet unlaid and configured before the order: `fertilise_field` returns `OK`, active, configured attachment `lime_capable_spreader`; completes within the day.
- Completion effect (probe P2e): `zoneSoils` Z-01 and Z-02 N 95 → 170.097 (+75.10 = 112.085 kg/ha × 0.67); `field.soil` N 98.748 → 102.060 (mineralisation only); zone pH unchanged (6.5); `get_fertilizer_applications` `{productId:'fertilizer-n', rateLbPerAcre:100, acres:40, quantityLb:4000, day:2, phase:'afternoon'}`.

## 3. Remediation status versus the matching audit

Resolved in the current tree:

- Uptake profile with `phQuality` is published (`get_nutrient_status.sufficiency.profile`, `get_observation.nutrientAdvice.sufficiency`).
- `nutrientSufficiencyBand` is shared by both read surfaces.
- `nitrogenRetentionForApplication` and `nitrateLeachingKgHa` exist and are on a live path.
- `get_nutrient_status` (order 1.93) is registered and phase `'*'`.

Still open (see [findings-and-fixes.md](findings-and-fixes.md)):

- F01 depletion float residue throws on the next uptake tick.
- F02 zoned fertilisation never reaches field-level soil/quality and is unobservable.
- F03 grid cell OM mineralisation is un-debited; F04 grid `qDay` double-counts quality.
- F05 pH-limited band unreachable and zoned N never acidifies.
- F06 fertilise order prerequisites and misleading queue path.
- F07 pre-plant `get_nutrient_status` false "adequate".
- F08 single-pass 33 % N loss not surfaced.
- F09 `PARTIAL_FILL` and exact-sized order failure.
- F10 grid demands are flat, not beta-shaped.
- F11–F14 minor read/compat gaps.

---

## 4. Implementation verification (2026-12-30)

Targeted checks run after implementing F01–F14 (no full suite, no golden regeneration):

| Check | Command | Result |
|---|---|---|
| Depletion regression (F01) | `bun test tests/unit/engine/crop-nutrients.test.ts` | 9 pass / 0 fail (new depletion test included) |
| Field/nutrient read surfaces (F02/F07/F11) | `bun test tests/unit/runner/observe-status-tools.test.ts` | 10 pass / 0 fail |
| Grid tick conservation + quality seams (F03/F04/F10) | `bun test tests/unit/engine/grid-audit-fixes.test.ts` | 17 pass / 0 fail |
| Spatial nutrient kernels (F03/F05/F12) | `bun test tests/unit/engine/spatial-nutrients-spray-health.test.ts` | 19 pass / 1 fail — the failure is the pre-existing `SPRAY_DAMAGE_CAP` assertion (received 0.7, expected 0.5), untouched by this change |
| Lint/format on touched files | `bunx biome check <21 touched files>` | 0 errors (warnings/infos only) |
| Pre-plant sufficiency probe (F07/F11) | seed-1 run, field soil N 10 / P 1 / K 2 / pH 4.8, `get_nutrient_status {cropId:'corn'}` | `deficient` bands, `phQuality:0.7`, pre-plant `profile`; `get_field_status.soil` now includes `phQuality`, `nitrogenSufficiency`, `phosphorusSufficiency`, `potassiumSufficiency`, `limitingNutrient` |
| pH band probe (F05) | `nutrientSufficiencyBand(1, 0.82, 4.8)` | returns `'pH limited'` |

Intentional output changes recorded instead of regenerating goldens: field-status soil keys (F11), pre-plant nutrient profile and `fertilizerRetention` on `get_nutrient_status` (F07/F08), zone soil summaries on field status/zone detail/observation (F02), fertilise response retention/effective-nutrient fields (F08), `PARTIAL_FILL` shortfall (F09), and optional harvest nutrient export fields on `HarvestLogEntry` / `HarvestSummaryRecord` (F14).
