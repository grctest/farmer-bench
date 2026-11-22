# Findings and fixes — nutrient-sufficiency uptake farmer

Severity-ranked findings from a source-verified audit of the stage-shaped nutrient-uptake loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`, through the work-order dispatcher and the nightly agronomy tick. The intended fixed-seed dispatcher/driver probes could not run because this environment injects `EIO reading ...` failures on many `src/**` files for every available bun binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | pH quality gate is inert: standard soils start in [6,7], acidification is 0.0002/lb, lime pulls to 6.8, so `phQualityFactor` is always 1. | 4 |
| F-02 | **High** | No tool exposes sufficiency, nutrient quality, or beta uptake/demand state; the persona's core signal is invisible. | 1, 3, 4 |
| F-03 | **Critical** | No fixed seed is profitable, no nutrient counterfactual/driver exists, and soil N/P/K have no terminal NAV value. | 5 |
| F-04 | Medium-High | Sufficiency reaches yield only through a small sensitivity exponent; over-fertilization burn is unreachable; magnitudes are provisional. | 4 |
| F-05 | Medium | Compact `FieldObservation` omits P/K/pH; free exact `get_field_status` undercuts the paid soil test. | 1 |
| F-06 | Medium | Split-N/incorporation timing payoffs are live in settlement but undiscoverable; no non-MRTN rate advisor. | 2 |
| F-07 | Low | Dead helpers: `nutrientCalibrationHooks` (no callers), `betaUptakePeak` and `soilTrafficabilityReason` (test-only / no production caller). | 1, 3, 4 |
| F-08 | Info (works) | Product→elemental conversion, pool mutation, GDD-beta uptake, harvest export, work-order binding/queueing, fallback schemas, 1460-tick clock all verified live. | all |
| F-09 | Info (env) | Runtime probes blocked by environment-injected EIO; findings are source-verified plus committed artifacts. | all |

---

## F-01 — High — pH quality gate cannot bind in a standard season

- **Evidence:** `phQualityFactor` (`src/farmbench/engine/soil.ts#phQualityFactor:511-518`) returns exactly 1 for pH 6–7 and floors at 0.7 only at pH 5 or 8. `createSoil` seeds pH 6.4 (sand/sandy loam), 6.5 (loam/silt loam), 6.6 (clay loam/clay) via `INITIAL_NUTRIENTS` (`soil.ts:163-173,201`). The only acidifying mutation is `ph: Math.max(4.5, soil.ph - effectData.rateLbPerAcre * 0.0002)` in `applyFertilizerWorkOrder` (`crop-operations.ts:222-230`) — 150 lb N/ac drops pH by 0.03. `applyLime` (`soil.ts:496-505`) moves pH *toward* 6.8, never above 7 from this start. The live call site is `agronomy.ts:1147-1149` (`nutrientQuality × phQualityFactor(soil.ph)`).
- **Effect:** breaching pH 6 from 6.5 needs ~2,500 cumulative lb N/ac; lime offers no yield benefit. The persona's "pH sufficiency" half is cost with no consequence, and `phQualityFactor` is effectively a constant 1. [[lat.md/crops#Soil]]
- **Fix:** introduce a documented acid-soil opening (pH 5.4–5.8) via `opening-scenarios.ts#buildOpeningState` so lime has a real one-season payoff, **or** raise the acidification coefficient in `crop-operations.ts:228` to a defensible value and publish the band. Add a seeded test where lime on an acid field raises `cumulativeQuality` and terminal NAV versus an unlimed control. If neither is desired, remove pH from the persona's advertised levers.

## F-02 — High — sufficiency and uptake state are not exposed by any tool

- **Evidence:** a caller trace of `sufficiency`, `uptakeShapes`, `betaUptake`, `nutrientUptake` across `src/farmbench/tools/**` returns zero files. `buildObservation` (`observe.ts:667`) has no nutrient-quality or sufficiency alert source; `FieldObservation` (`observe.ts:173-190`) carries only `soilNitrateKgHa` (`:186,696`). `get_field_status` (`observability.ts:94,164-171`) shows N/P/K/pH pools but no derived state. `betaUptakePeak` (`nutrient-demand.ts:536`) is test-only (`tests/unit/engine/nutrient-demand.test.ts:6,36`).
- **Effect:** the agent can see pool magnitudes but not whether the crop is Liebig-limited, what fraction of demand has been met, or when the beta peak occurs — so "follow stage-shaped uptake" cannot be executed from the tool surface alone. [[lat.md/tool-catalog#Observation and memory]] [[lat.md/nutrient-herd-detail#Uptake shapes]]
- **Fix:** add a `get_nutrient_status` read tool that calls `nutrientSufficiency`, `cropUptakeShapes`, `betaUptakePeak`, `cropPotentialNutrientUptakeKgHa` with the stand's `gddAccrued`/`gddTarget`/`yieldPotentialPerAcre`, and returns per-nutrient `uptakeFraction`, `limitingNutrient`, `nutrientQuality`, `phQualityFactor`, `relativeThermalTime`, and `enablingTool: 'fertilise_field'`. Add a `nutrientAlerts()` source to `buildObservation` (`observe.ts:667`, assembly near `:930-960`) keyed on a published sufficiency threshold. Register a fallback-schema entry in `tools/input-schema-fallbacks.json` and validate via `runner/tool-validation.ts#validateToolArgs` ([[lat.md/tool-domains#Schema fallbacks]]).

## F-03 — Critical — profitability, counterfactual, and terminal soil value all missing

- **Evidence:** `docs/reference/scripted-year-baseline.json` seeds 1/2/3 show `profitCents` −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, one harvested lot; root `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] confirm no profitability floor. `docs/reference/` contains no nutrient scenario. `scoreFarmRun` has no soil N/P/K bucket (`scoring.ts:117-118` are `soil_moisture`/`soil_probe` capabilities, not nutrient assets); `growingCropValueCents` (`crop-valuation.ts:34-53`) values only the standing crop.
- **Effect:** the physiology is consequential for bushels but unproven for NAV; residual P/K/lime are pure cost at settlement, and no acceptance test shows a beta-timed agent beating a naive planter. [[lat.md/scoring#NAV and outcomes]] [[lat.md/runner-scripts#Lifecycle drivers]]
- **Fix:** add a `nutrient_response` lifecycle driver with `DRIVER_BANDS` in `runner/lifecycle-drivers.ts` asserting seed-1 yield/NAV beats both no-fertilizer and flat-rate arms; rebalance fixed draw or yields and enforce a floor in `scripts/check-reference-year.ts` + V-gates; optionally add a small banded residual-P/K NAV bucket with an anti-dumping test.

## F-04 — Medium-High — sufficiency impact dampened and burn guard unreachable

- **Evidence:** `yieldPotential` (`yield.ts:12-20`) takes no nutrient/pH input; sufficiency reaches yield only via `nutrientQuality` (`crop-nutrients.ts:262-279`) into `dailyQualityProduct`'s sensitivity-weighted geometric mean (`phenology.ts:341-379`). Nutrient weight is 0.20 for corn, 0.12 for soybean (`phenology.ts#CROP_STRESS_WEIGHTS:393-411`), so sufficiency 0.5 gives a daily factor ≈0.87/0.92, not 0.5. The weights are marked "provisional … pending the M13-10 domain review" (`phenology.ts:381-391`). `PK_BURN_RATIO_TRIGGER = 10` / `N_BURN_FLOOR = 0.3` (`spatial-nutrients-spray-health.ts:77-81`) require soil N >10× crop demand (~2,580 kg/ha for 200 bu corn, `nutrient-demand.ts:121-127`) — about fifteen 150 lb/ac passes. `nutrientCalibrationHooks` (`crop-nutrients.ts:129-159`) marks the magnitudes provisional but is uncalled.
- **Effect:** the feedback signal is too weak and the over-application penalty too remote to tightly discipline an agent, and the uncertainty is not published. [[lat.md/crops#Yield and harvest]]
- **Fix:** calibrate and band-test the nutrient sensitivity exponent against a measured yield-loss percentage; lower the burn thresholds into the 1–3-application range and re-run the burn band tests; expose the provisional status through the F-02 tool by calling `nutrientCalibrationHooks`.

## F-05 — Medium — compact observation omits P/K/pH; soil test is redundant

- **Evidence:** `FieldObservation` (`observe.ts:173-190`) exposes `soilNitrateKgHa` only (`:186,696`), whereas `get_field_status` returns exact N/P/K/pH (`observability.ts:164-171`). `soil_test` (`field-work.ts:676-681`) costs $15 and 1–3 business days for values the free tool already publishes; `get_fertilizer_applications` (`observe.ts:525`) gives history only. No `nutrientAlerts()` exists in `buildObservation`.
- **Effect:** an agent relying on the per-round observation plans P/K/pH blind, and the paid soil-test decision has no information value for this persona. [[lat.md/precision-agronomy#Soil testing]]
- **Fix:** add `phosphorusKgHa`, `potassiumKgHa`, `soilPh` and derived sufficiency fields to `FieldObservation` and populate them in the builder; return `soilTrafficabilityReason(field.soil)` (`soil.ts:322-326`) on blocked-work responses. If exact free truth is intentional, document that `soil_test` is for provenance/sampling-condition diagnostics rather than information gain.

## F-06 — Medium — timing and rate levers live but undiscoverable in scope

- **Evidence:** `applyFertilizerWorkOrder` rewards staged N via `splitNitrogenEfficacy` and discounts unincorporated surface N via `ureaIncorporationEfficacy` (`crop-operations.ts:171-205`), and `createFertilizerWorkOrder` carries `growthStageAtApplication` / `incorporationPlanned` in `effectData` (`registry-work-orders.ts:723-738`). Neither helper is tool-exposed, and the `fertilise_field` description (`field-work.ts:406-407`) mentions only product/rate/machine/operator. The only rate advisor is MRTN (`observe.ts:570-734`), explicitly out of scope and self-described as ignoring P/K/manure credits (`:734`). `scenario.ts#INVENTORY:82-111` has no fertilizer, so an `order_input` must precede the pass.
- **Effect:** the agent cannot learn that timing changes delivered nutrient units, and has no non-MRTN way to convert a pool deficit into a product rate. [[lat.md/tool-domains#Work-order tools]]
- **Fix:** expand the `fertilise_field` description to name `growthStageAtApplication`/`incorporationPlanned`; add a `get_fertilizer_plan` tool returning split-N/incorporation efficacy and exact work-order arguments; add a `get_nutrient_rate_advice` tool built on `cropPotentialNutrientUptakeKgHa` minus pools/credits with `enablingTool: 'fertilise_field'`; seed minimal opening fertilizer inventory or add a buy-and-stage shortcut.

## F-07 — Low — dead and test-only helpers

- **Evidence:** `nutrientCalibrationHooks` (`crop-nutrients.ts:129-159`) has no callers in `src/` or `tests/`. `betaUptakePeak` (`nutrient-demand.ts:536-539`) is imported only by `tests/unit/engine/nutrient-demand.test.ts:6,36`. `soilTrafficabilityReason` / `trafficabilityReason` (`soil.ts:322-326,342`) have no production callers (carry-over from the rain audit).
- **Effect:** published helpers that would carry evidence status, peak timing, or blocked-field explanations never reach an agent; they are maintenance surface without behavior.
- **Fix:** route all three through the F-02/F-05 read tools, or delete them and their tests; add an unused-exports ratchet entry if intentionally retained ([[lat.md/scripts-and-tooling#Verification scripts]]).

## F-08 — Info (verified working, no fix required)

- `fertilizerNutrientApplication` (`fertilizer.ts:32-59`) product→elemental N/P/K conversion, with validation and lb/ac→kg/ha and P₂O₅/K₂O factors (`soil.ts:142-143,604-612`).
- `applyFertilizerWorkOrder` (`crop-operations.ts:138-250`): inventory consumption, split-N/incorporation efficacy, `applyNutrients` → `applyNutrientFlux` pool mutation (`soil.ts:460-469,521-562`), pH drift, balanced ledger posting.
- `createFertilizerWorkOrder` (`registry-work-orders.ts:383-743`): product/rate/inventory validation, `fertilize_soil` effectData, machine/operator binding or queueing via `maybeActivateCropWorkOrder(..., { requireRunnable: true })`, settlement via `crop-completion.ts:1240`.
- `applyCropNutrientUptake` (`crop-nutrients.ts:163-280`) called each tick from `agronomy.ts:763-774`, with beta CDF demand (`nutrient-demand.ts:470-533`), legume fixation, mineralization, N burn and fruit-set coupling; soil written back (`agronomy.ts:858`) and uptake accumulated (`crop-completion.ts:1374-1383`).
- `settleCropNutrientsAtHarvest` (`crop-nutrients.ts:283-359`) called at `crop-completion.ts:819`, with pool-capped export and residue return.
- `get_field_status` (`observability.ts:91-100,164-171`) exact pool/pH read, `soil_test` (`field-work.ts:676-681`), `get_fertilizer_applications` (`observe.ts:525`); fallback schemas for `fertilise_field`, `activate_work_order`, `get_field_status`, `soil_test` (`tools/input-schema-fallbacks.json`).
- Four-phase/365-day clock (1460 ticks; `clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`), dual-basis scoring (`scoring.ts#scoreFarmRun`), standard/realism separation ([[lat.md/architecture#Rulesets and comparability]]).

## F-09 — Info (environment limitation)

- `bun run farmbench --help` fails with `error loading current directory` / `EIO ... Cannot read directory src/farmbench/cli/commands`; `./node_modules/.bin/bun` throws `Input/output error`; `/workspace/.tools/bun` and `/home/opencode/bun` report `1.4.4` but cannot import `cli.ts` due to injected EIO on `src/**`. No live model provider invoked.
- **Fix:** rerun the fixed-seed dispatcher probe and any new `nutrient_response` driver once the injected filesystem errors are removed; until then treat this audit as source-verified plus committed-artifact evidence.

## Recommended fix order

1. **F-02, F-05** — expose sufficiency, uptake, demand curve and full N/P/K/pH in tools and observations; without perception the loop cannot be driven.
2. **F-01, F-06** — make the pH lever reachable (or drop it) and make split-N/timing payoffs discoverable, so the agent's two timing decisions have real, legible consequences.
3. **F-04, F-07** — calibrate the nutrient sensitivity and burn thresholds, publish provisional status, and route or retire dead helpers.
4. **F-03** — add the nutrient counterfactual driver and score band, rebalance economics/enforce a profitability floor, and decide whether residual soil fertility earns NAV.
5. **F-09** — rerun seeded runtime probes when the environment permits; verify a sufficiency-aware agent beats naive and flat-rate planters on seed 1.
