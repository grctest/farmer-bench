# Findings and fixes — nitrogen-MRTN steward farmer (v3)

Severity-ranked, file/symbol-level findings for the nitrogen-efficiency strategy, re-derived from current source and seed-1 dispatcher probes. There is **no v1/v2 folder for this scenario**, so every finding is NEW; where a mechanic was fixed in an earlier *cross-persona* pass, that is noted in-place but not re-counted as a v1/v2 finding of this audit.

Post-v2 context verified this session (`lat.md/agent-readiness.md#Post-v2 remediation pass`, `#Final remediation pass`): fertilizer reservation/inventory checks, capacity-bound work-order binding/queueing, settlement of premiums to cash, deduplicated notices, and determinism/invariants all hold. Those passes did not touch the nutrient-advice tool surface, which is where this persona's blockers live.

## Severity ranking

| ID | Severity | Status | Finding |
|---|---|---|---|
| NM-1 | High | NEW | Alfalfa/rye credits and full `cornNitrogenRecommendation` have no public tool |
| NM-2 | High | NEW | Fall-anhydrous/wet-spring timing advisory-only and unreachable |
| NM-3 | High | NEW | `apply_manure` provider schema omits all required args; no manure at opening |
| NM-7 | High | NEW | Seed-1 profit negative at every N rate; right-rate N is a pure cost |
| NM-4 | Medium | NEW | Soil N/pH invisible without a paid test; no N in free observations |
| NM-5 | Medium | NEW | `nitrateCreditDecay`/`betaUptakePeak` dead; credit banked before availability |
| NM-6 | Medium | NEW | No fertility-specific observation/opportunity or sufficiency read-out |
| NM-8 | Medium | NEW | `rateLbPerAc` validation alias ignored by `fertilise_field` handler |
| NM-9 | Low | NEW | MRTN band under-reports supported previous crops (alfalfa) |
| NM-10 | Low | NEW | MRTN band price ratio stale (0.10 solved vs $0.55/lb catalog N), never re-checked |

---

## NM-1 (High) — Credit guidance is engine-only, not on the tool surface

**Evidence:** `cornNitrogenRecommendation` (`src/farmbench/engine/nutrient-recommendations.ts#cornNitrogenRecommendation`, line 427) computes alfalfa/legume credits (`ALFALFA_NITROGEN_CREDIT_BANDS` at :144), cereal-rye immobilization (`cerealRyeImmobilizationPenaltyLbAc` at :159), manure/OM/nitrate credits, fall plan, rescue and P/K/lime. Grep shows its only non-test caller is a warning at `src/farmbench/tools/registry-work-orders.ts:604`. `get_corn_mrtn_n_rate_band` (`src/farmbench/tools/registry/observe.ts:565`) calls only `cornMRTNNitrogenBand`; its `nitrogenCredits` block (`:721-732`) reports `organicMatterCreditLbNPerAcre: 0`, `appliedToBand: false`. Probe: `previous_crop:'alfalfa'` returned the soybean band 135–160 with no alfalfa credit applied.
**Intent:** `[[nutrient-herd-detail#Nutrient management and herd detail#Recommendations]]`.
**Fix:** Register a read-only `get_nitrogen_recommendation` tool in `src/farmbench/tools/registry/observe.ts` forwarding the full input interface of `cornNitrogenRecommendation` and returning the whole `CornNitrogenRecommendation` (including `appliedCreditLbNPerAcre`, `cerealRyeImmobilizationLbNPerAcre`, `legumeLbNPerAcre`, `fallAssessment`, `priceRatio`). Expose `legumeNitrogenCreditLbAc` and `ALFALFA_NITROGEN_CREDIT_BANDS` values in that result.

## NM-2 (High) — Fall-anhydrous and wet-spring rules never gate an application

**Evidence:** `fallAnhydrousAllowed` / `wetSpringRetention` (`src/farmbench/engine/nutrient-timing.ts:19,32`) are called only from `fallNitrogenAssessment` → `cornNitrogenRecommendation`; `fertilise_field`'s handler (`src/farmbench/tools/registry-work-orders.ts:416-620`) never reads soil temperature, application day, N form or inhibitor. Probe: F-001 at day 280 was `soilTempC:-1.5`, `trafficable:false`, yet fertilizing had no timing gate.
**Intent:** `[[nutrient-herd-detail#Nutrient management and herd detail#Timing and retention]]`.
**Fix:** (a) add `get_fall_n_assessment` read-only tool wrapping `fallNitrogenAssessment`; (b) in `src/farmbench/tools/registry-work-orders.ts` reject/flag a fall anhydrous order when `fallAnhydrousAllowed` is false (`FALL_N_BLOCKED` with `soilTempC`/`applicationDay`), and attach the `wet_spring_loss` warning when `wetSpringRetention < 0.9`, wiring the result into `fallAdjustedLbNPerAcre`.

## NM-3 (High) — `apply_manure` is unusable from the published tool schema

**Evidence:** `findTool('apply_manure').inputSchema.properties` (`probe-nitro-apply.ts`) lacks `manure_kg`/`manureKg`, `application_method`/`applicationMethod`, `hours_to_incorporation`/`hoursToIncorporation` and all setback/winter keys, while the schema is closed (`additionalProperties:false`, `src/farmbench/tools/registry.ts:234-246`). Handler requires them (`src/farmbench/tools/registry/manure.ts:186,225`). Seed-1 layer herd has 0–4.4 kg manure (`probe-nitro-apply.ts`).
**Intent:** `[[environmental-systems#Environmental systems#Manure application]]`.
**Fix:** extend `TOOL_ARG_KEYS_BY_NAME` / `COMMON_TOOL_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts:11-145` with the manure args and regenerate `input-schema-fallbacks.json`; add a catalog-priced manure input or `buy_manure` tool and charge application labor/machinery so it is not free N; seed a small opening manure stock or document the herd prerequisite.

## NM-7 (High) — No seed-1 profitability, and N spending is never rewarded

**Evidence:** steward seasons (seed 1, in-window planting, full 365 days) — no-N −6,637,679¢, 150 lb/ac −6,953,729¢, 300 lb/ac −7,256,129¢ (`probe-nitro-profit3.ts`). Lifecycle `crops_only` −$90.4k, `scripted_farm_year` −$56.3k. `README.md:3-7`, `[[validity-evidence#Baselines]]` confirm no profitability floor.
**Intent:** profitable conventional-fertilizer year per prompt §2/§7.
**Fix:** external economic calibration of fixed costs and realized yield (known open item; do not invent constants). Make the harvest→dry→`scheduleHaul`→`sell_spot` chain discoverable from `harvest_field` results, then add a regression test that right-rate N beats no-N and over-application on seed 1.

## NM-4 (Medium) — Free observations omit soil N

**Evidence:** `get_field_status` row (`src/farmbench/tools/registry/observability.ts:158-192`) has water/temp/GDD/crop/history/zones but no nutrients or pH. `get_soil_report`'s `coarseEstimate.analytes` = `{ph:6.5, phosphorusPpm:9, potassiumPpm:64, organicMatterPct:3}` and `notEstimated:['nitrateNitrogenPpm','ammoniumNitrogenPpm']` (`probe-nitro-apply.ts`).
**Fix:** add a `soilNutrients` block to `get_field_status` gated by observability level; keep nitrate as a paid test but expose pH/P/K/OM/nitrate-pool where the design allows.

## NM-5 (Medium) — Dead helpers and early nitrate credit

**Evidence:** `nitrateCreditDecay` (`src/farmbench/engine/nutrient-timing.ts:53`) and `betaUptakePeak` (`src/farmbench/engine/nutrient-demand.ts:536`) have no callers. `soil_test` applies `creditedKgHa` at sampling (`src/farmbench/tools/registry/field-work.ts:809-815`) though `soilTestResultAvailable` is false until day 3.
**Fix:** route live decay through `nitrateCreditDecay`; expose `betaUptakePeak` via a nutrient-status tool; apply the nitrate credit only when `soilTestResultAvailable` first turns true, idempotently by test id.

## NM-6 (Medium) — No fertility observation/opportunity

**Evidence:** `buildObservation` (`src/farmbench/engine/observe.ts:643`) publishes generic alerts/opportunities; no N-sufficiency/uptake view. The four-item opportunity slice does not name any fertility tool.
**Fix:** add a `nutrient` observation slice and a `visibleProfitOpportunities` entry naming `get_corn_mrtn_n_rate_band` and `fertilise_field`.

## NM-8 (Medium) — Rate alias accepted by validation, ignored by handler

**Evidence:** `REQUIRED_TOOL_ARGS.fertilise_field` accepts `rateLbPerAc` (`src/farmbench/tools/registry.ts:263-267`); handler reads `rateLbPerAcre ?? rate_lb_ac` (`src/farmbench/tools/registry-work-orders.ts:416-418`). Probe using `rateLbPerAc` → `VALIDATION_ERROR`.
**Fix:** add `rateLbPerAc` to the handler reads, or remove it from the validation alternatives.

## NM-9 (Low) — MRTN band under-reports supported rotations

**Evidence:** `get_corn_mrtn_n_rate_band`'s `UNSUPPORTED` payload lists `['corn','soybean']` (`src/farmbench/tools/registry/observe.ts:595`) while `cornMRTNNitrogenBand` accepts `alfalfa`.
**Fix:** add `'alfalfa'` to the advertised list.

## NM-10 (Low) — Stale MRTN price basis

**Evidence:** bands solved at ratio 0.10 (`src/farmbench/engine/nutrient-recommendations.ts:218`), catalog N is 55¢/lb (`src/farmbench/catalog/data/products/fertilizer.json:9`); `mrtnPriceRatioCheck` (`:229`) would flag ~0.12 but the exposed band tool never calls it.
**Fix:** call `mrtnPriceRatioCheck` in `get_corn_mrtn_n_rate_band` with live catalog prices and publish `withinPublishedRange`, or re-solve the band.

## Verified working (retained for traceability)

- `fertilizerNutrientApplication`/`isFertilizerProductId` (`src/farmbench/engine/fertilizer.ts:17,32`) and product→soil N mutation via a settled `fertilize_soil` work order (probe: 52.5 → 249.88 kg/ha N).
- `applyNutrients`, `applyLime`, `phQualityFactor`, `dailyNitrogenMineralizationKgHa`, `dailyDenitrificationLossKgHa`, `nutrientMassBalance` (`src/farmbench/engine/soil.ts:456,492,507,610,661,703`) and their live tick callers (`soil.ts:344`, `agronomy.ts:995`).
- `cropUptakeShapes`/`CropUptakeBaseline`/`cumulativeBetaUptake`/`cropNitrogenFixationFraction` wired through `applyCropNutrientUptake` (`src/farmbench/engine/crop-nutrients.ts:163`, `agronomy.ts:655`).
- `settleCropNutrientsAtHarvest` cap (`src/farmbench/engine/crop-completion.ts:755`) and `barleyProteinPctFromNitrogen` via `get_malting_n_guidance` (`src/farmbench/tools/registry/observability.ts:1111`).
- Soil-test turnaround/business-day gating and nitrate credit applied to soil N (`src/farmbench/engine/soil-test.ts:300,308,453`; `src/farmbench/tools/registry/field-work.ts:785`).
- Manure engine math (`src/farmbench/engine/manure-application.ts:265,280,423,668`) — correct in isolation; only the tool surface is broken.
