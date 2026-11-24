# Findings and fixes — nitrogen-MRTN steward farmer (v4)

Severity-ranked, file/symbol-level re-derivation against current source. There was no v1/v2 folder for this scenario; every v3 finding (NM-1…NM-10) was checked against the current tree. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed)**; the published reference baseline was read directly. Status vocabulary: `FIXED` (v3 finding closed by an applied post-v3 fix), `still-open` (confirmed present now), `NEW`/`REGRESSED`.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| NM-1 | High | still-open | Full `cornNitrogenRecommendation` (alfalfa/rye/OM/rescue/P-K-lime) has no read tool. |
| NM-2 | High | still-open | Fall-anhydrous / wet-spring helpers advisory-only; no application gate. |
| NM-3 | High | still-open | `apply_manure` provider schema omits every load-bearing argument. |
| NM-7 | High | still-open (partial) | Published flags verified bidirectionally; seed 1 unprofitable, no MRTN-rate band. |
| NM-4 | Medium | FIXED | Soil N/P/K/pH/OM now in `get_field_status` (`observability.ts:178-186`); nutrient tools added. |
| NM-5 | Medium | still-open (partial) | `betaUptakePeak` wired; `nitrateCreditDecay` dead; credit banked at sampling. |
| NM-6 | Medium | FIXED (partial) | `get_nutrient_status`/`get_nitrogen_balance` publish N pools, sufficiency and enabling tools; `buildObservation` still has no nutrient slice. |
| NM-8 | Medium | still-open | `rateLbPerAc` validation alias ignored by handler. |
| NM-9 | Low | still-open | MRTN band under-reports supported previous crops. |
| NM-10 | Low | still-open | MRTN price ratio check never invoked by the band tool. |

---

## NM-7 (High) — still-open (partial): published flags verified; seed 1 unprofitable

**v3 claim:** every seed-1 season deeply negative; right-rate N a pure cost; "no profitability floor" (cited `README.md:3-7`, `validity-evidence#Baselines`).

**Current evidence (source-verified):** `docs/reference/scripted-year-baseline.json:18-43` seed 1 opening 21,134,000 → terminal 20,655,165, `profitCents: -478835`, `profitable: false`; seeds 2/3 +945,707 / +1,469,650 with `profitable: true` (`json:30,41`). `scripts/check-reference-year.ts:13` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the published-flag threshold; `:40-55` fails closed in both directions when a published flag disagrees with recomputed profit. `lat.md/validity-evidence.md:11` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks; root `README.md:3,5` documents this. `CHANGELOG.md:3` records the additional-readiness regeneration that made seed 1 unprofitable.

**Residual:** seed 1 remains unprofitable, so the persona cannot validate a profitable year; the "right-rate N beats no-N/over-application" assertion was a v3 probe result and was **not re-probed**, and no MRTN-specific driver/band exists in `src/farmbench/runner/lifecycle-drivers.ts`. Both the whole-year outcome and the persona-specific payoff remain unproven.

## NM-1 (High) — still-open: credit guidance is engine-only

**Evidence:** `cornNitrogenRecommendation` (`src/farmbench/engine/nutrient-recommendations.ts#cornNitrogenRecommendation`) still returns the full credit/price-check structure (`priceRatio` field at `:437`, `mrtnPriceRatioCheck` call at `:562`). The only registered guidance tool is `get_corn_mrtn_n_rate_band` (`src/farmbench/tools/registry/observe.ts:568`), which calls only `cornMRTNNitrogenBand`; no `get_nitrogen_recommendation` tool exists (grep-verified). **Fix:** register a read-only tool forwarding the full `CornNitrogenRecommendation` (credits, immobilization, fall assessment, price ratio).

## NM-2 (High) — still-open: timing never gates application

**Evidence:** `fallAnhydrousAllowed`/`wetSpringRetention` remain in `src/farmbench/engine/nutrient-timing.ts` with no tool and no enforcement in the `fertilise_field` handler (`src/farmbench/tools/registry-work-orders.ts:424` still reads only the rate/season args). **Fix:** add `get_fall_n_assessment` and reject/flag a fall-anhydrous order on warm soil with `FALL_N_BLOCKED`.

## NM-3 (High) — still-open: `apply_manure` unusable from schema

**Evidence:** `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME:11`, `COMMON_TOOL_ARG_KEYS:268`) still contains no `manure_kg`/`manureKg`, `application_method`, `hours_to_incorporation` or setback/winter keys (grep-verified). **Fix:** extend the fallback key set with the manure args, regenerate `input-schema-fallbacks.json`, and price/seed manure so it is not free N.

## NM-4 (Medium) — FIXED: soil N and pH now free to observe

**Current evidence:** `get_field_status` now returns a `soil` block with `organicMatterPct`, `nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa` and `ph` (`src/farmbench/tools/registry/observability.ts:178-186`). New read-only tools `get_nutrient_status` (`:1071`) and `get_nitrogen_balance` (`:1103`) expose N/P/K/pH, lime status, sufficiency rows, nitrate pool and denitrification flux. **Fix status:** landed; nitrate lab-credit timing remains NM-5.

## NM-5 (Medium) — still-open (partial): dead helper, early credit

**Evidence:** `betaUptakePeak` (`src/farmbench/engine/nutrient-demand.ts:541`) now has a live caller at `:606` (partial fix). `nitrateCreditDecay` (`src/farmbench/engine/nutrient-timing.ts:126`) still has no caller (grep-verified), and `soil_test` still applies `creditedKgHa` at sampling (`src/farmbench/tools/registry/field-work.ts:816-844`) before `soilTestResultAvailable` turns true. **Fix:** route live decay through `nitrateCreditDecay`; apply the credit idempotently when the result first becomes available.

## NM-6 (Medium) — FIXED (partial): fertility-specific reads now exist

**Current evidence:** `get_nutrient_status` (`src/farmbench/tools/registry/observability.ts:1071`) publishes N/P/K/pH, lime status and sufficiency with `enablingTool: 'fertilise_field'`; `get_nitrogen_balance` (`:1103`) publishes nitrate pool, denitrification and the anaerobic gate — the dedicated fertility reads v3 said were absent. **Residual:** `src/farmbench/engine/observe.ts` still has no `nutrient`/`fertil`/`mrtn`/`nitrogen` view or fertility opportunity in `buildObservation` (grep-verified). **Fix:** add a `nutrient` observation slice and a `visibleProfitOpportunities` entry naming `get_corn_mrtn_n_rate_band`/`get_nutrient_status`.

## NM-8 (Medium) — still-open: rate alias ignored

**Evidence:** `src/farmbench/tools/registry.ts:272,325` still lists `rateLbPerAc`; the `fertilise_field` handler (`src/farmbench/tools/registry-work-orders.ts:424`) reads only `rateLbPerAcre ?? rate_lb_ac`. **Fix:** read `rateLbPerAc` in the handler or drop it from validation alternatives.

## NM-9 (Low) — still-open: rotation list stale

**Evidence:** `src/farmbench/tools/registry/observe.ts:598` still advertises `supportedPreviousCrops: ['corn','soybean']` while the engine band accepts alfalfa. **Fix:** add `'alfalfa'`.

## NM-10 (Low) — still-open: stale price basis

**Evidence:** `mrtnPriceRatioCheck` (`src/farmbench/engine/nutrient-recommendations.ts:229`) is called only inside `cornNitrogenRecommendation` (`:562`), never by `get_corn_mrtn_n_rate_band`. **Fix:** call it with live catalog prices and publish `withinPublishedRange`, or re-solve the band.

## Verified working (retained for traceability, not re-probed)

Product→nutrient conversion and fertilizer work-order settlement (`src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`), `applyNutrients`/`applyLime`/mineralization/denitrification/mass-balance (`src/farmbench/engine/soil.ts`), uptake/fixation through `applyCropNutrientUptake` (`src/farmbench/engine/crop-nutrients.ts`), capped harvest export (`src/farmbench/engine/crop-completion.ts#settleCropNutrientsAtHarvest`), malting-protein guidance (`get_malting_n_guidance`), and soil-test turnaround/credit plumbing (`src/farmbench/engine/soil-test.ts`). These were v3 probe-confirmed and their symbols remain present in current source.

## v3 findings closed by applied fixes

- **NM-4** — soil N/P/K/pH now in `get_field_status` (`observability.ts:178-186`) and `get_nutrient_status`/`get_nitrogen_balance` registered (`observability.ts:1071,1103`).
- **NM-6 (partial)** — dedicated fertility reads landed (`observability.ts:1071,1103`); the `buildObservation` nutrient slice is still open.
- **NM-7 remains still-open (partial):** published flags are verified bidirectionally (`scripts/check-reference-year.ts:40-55`), but seed 1 is unprofitable and no MRTN-rate band exists (`docs/reference/scripted-year-baseline.json:18-43`).
- Partial: **NM-5** (`betaUptakePeak` wired at `nutrient-demand.ts:606`) — retained as still-open because the decay/credit-timing residuals remain.
