# Findings and fixes

Re-derived on 2026-12-28 for `prompts/environmental-prompts/08-soil-class-ceiling-stones-farmer.md`. Evidence classes are marked per finding: `source-verified` (anchor resolved and path inspected) and/or `runtime-probed` (fixed-seed `seed=1` probe through the public tool surface or the engine functions settlement calls).

| ID | Severity | Area | Evidence | Summary |
|---|---|---|---|---|
| F-01 | **High** | Wet compaction | source-verified + runtime-probed | Wet branch of `compactionUplift` / `compactionAfterPass` is unreachable in real field states |
| F-02 | **High** | Lime reads | source-verified + runtime-probed | `recommend_lime` cannot be called: generated schema omits `targetPh`/`bufferPh` |
| F-03 | **Medium** | Soil orientation | source-verified + runtime-probed | `get_soil_report` rejects `field_id`/`fieldId` at the schema boundary |
| F-04 | **Medium** | Stone action | source-verified + runtime-probed | Stone picking is hidden behind undocumented `start_work_order operation:'stone_pick'` |
| F-05 | **Medium** | Counterfactual evidence | source-verified + runtime-probed | `soil-class-ceiling-stones-farmer` lens varies only stoneLoad + soil N, never class or lime |
| F-06 | **Medium** | Harvest parity | source-verified | Whole-field double-counts stone dockage (quantity + price); zoned harvest omits `soilGradingQualityFactor` |
| F-07 | **Medium** | Lime staleness | source-verified | Re-test timestamp uses `sampledAt` in `get_soil_report` and `availableAt` in harvest/observation |
| F-08 | **Low** | Lime reachability | source-verified | 274-day within-horizon stale window is narrow for a normal harvest calendar |
| F-09 | **Low** | Docs / provenance | source-verified | Stone/compaction detail is thin in `crops.md`; class table provenance stays `untracked` |

## F-01 (High) — Wet-ground compaction uplift never fires

**Where:** `src/farmbench/engine/soil-grading.ts#compactionUplift` (threshold `wet = wetness > 0.85`), `src/farmbench/engine/crop-operations.ts#compactionAfterPass` (`wfps > 0.85`), `src/farmbench/engine/crop-zones.ts#dynamicWaterFilledPoreSpace` (`waterMm / (saturation*1000)`), `src/farmbench/engine/soil.ts#updateSoilWithFlux` (clamps `waterMm` to `fieldCapacityMm`).

**Problem:** `dynamicWaterFilledPoreSpace` divides stored water by saturated pore volume. Because `updateSoilWithFlux`, irrigation and burst-spill all clamp water to `fieldCapacityMm`, and the texture table's `fieldCapacityMm/(saturation*1000)` is at most ~0.58 (loam 0.50, clay 0.51), WFPS never exceeds ~0.58 and never reaches the 0.85 gate. A 300 mm rain probe on the opening loam field left `waterMm = 200`, `WFPS = 0.50`, `wet = false`. Even `trafficOverride:true` on a trafficability-saturated field cannot trigger it. The `+0.15` wet base in `compactionAfterPass` is dead code as well.

**Fix:**
- Derive the wet signal from a reachable quantity: use `plantAvailableWaterFraction(soil) >= TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` (already the trafficability gate) or `waterMm / fieldCapacityMm` as the wetness basis, and set the wet threshold to the published field-capacity band (e.g. ≥ 0.5 WFPS). Keep both writers reading one shared helper.
- Replace the impossible `enh-slice-06.test.ts` fixture (`waterMm:540, saturation:0.6`) with a valid texture state at field capacity (`waterMm=fieldCapacityMm`, `saturation` from `SOIL_NITROGEN_BASELINES`), and assert the wet uplift is strictly greater than the dry uplift.
- Add a forced-pass regression (`trafficOverride:true` on a field at field capacity) that asserts a nonzero compaction delta.

## F-02 (High) — `recommend_lime` is uncallable

**Where:** `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries` (`recommend_lime`, handler reads `targetPh` and `bufferPh`); generated schema from `src/farmbench/tools/registry.ts#fallbackInputSchema` + `src/farmbench/tools/input-schema-fallbacks.json` (`recommend_lime` has no entry; `handlerArgSurfaceFor('recommend_lime',{strict:true})` is empty).

**Problem:** Runtime calls `recommend_lime {targetPh:6.8}` → `VALIDATION_ERROR (must NOT have additional properties)`, and `recommend_lime {}` → `VALIDATION_ERROR (targetPh required)`. There is no valid invocation, so the per-zone lime recommendation read is dead.

**Fix:** Give `recommend_lime` an explicit `inputSchema` declaring `targetPh`/`target_ph` and `bufferPh`/`buffer_ph` (and `fieldId`/`field_id`), or add those keys to the read-tool allowlist/fallback generator. Add a schema test asserting the `targetPh` call succeeds.

## F-03 (Medium) — `get_soil_report` rejects its field argument

**Where:** `src/farmbench/tools/registry/observe.ts` (`get_soil_report`, invoke reads `fieldId`/`field_id`); the generated schema (`fallbackInputSchema` → `readToolArgKeys`) drops the field keys because the tool description does not contain the word "field".

**Problem:** `get_soil_report {field_id:'F-001'}` → `VALIDATION_ERROR (must NOT have additional properties)`. Only the no-arg call succeeds and returns every field; an agent with multiple fields cannot scope its read.

**Fix:** Add an explicit `inputSchema` to `get_soil_report` that includes `fieldId` and `field_id`, or ensure `readToolArgKeys` keeps keys reported by `handlerArgSurfaceFor` regardless of description words. Add a regression test for the field-scoped call.

## F-04 (Medium) — Stone picking is not discoverable

**Where:** observation `src/farmbench/engine/observe-views.ts` (`stoneAfterPick`, `stoneBruiseRiskAfterPickPct` with no `enablingTool`); `src/farmbench/tools/registry/scheduler.ts` (`start_work_order` description does not list `stone_pick`); `src/farmbench/engine/crop-operations.ts` (`stone_pick` effect); `src/farmbench/tools/registry-work-orders.ts` (`stone_pick` ceiling gate).

**Problem:** The only way to pick stones is `start_work_order {operation:'stone_pick'}`, an undocumented operation string; it creates a `proposed` order (machine/operator args ignored) and a dedicated `stone_picker` must be acquired first. A text-only agent has no hint linking the observation's stone risk to an action.

**Fix:** Register a `stone_pick_field` tool (or add an explicit `nextTool`/`enablingTool` in the stone observation block) and document the operation with its machine requirement. Optionally let the stone-pick entry accept `machineId`/`operatorId` for one-call activation.

## F-05 (Medium) — Lens does not exercise the class ceiling or stale lime

**Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts` (`COUNTERFACTUAL_SPECS` → `soil-class-ceiling-stones-farmer`, seam `field.stoneLoad + soil N`, careful `{stoneLoad:0, ...FERTILE}` vs control `{stoneLoad:3, ...DEPLETED}`).

**Problem:** The fixed-seed lens named for this prompt never varies `field.soilClass` or `field.lime`; the 10-day run (`seed=1`) produced a `+52,377¢` NAV delta from stone+N only. Validity evidence therefore does not prove the class ceiling or stale lime are live.

**Fix:** Add class and lime arms to the lens (or new lenses): `soilClass: 'A+'` vs `'C'` at planting, and `field.lime` fresh vs stale with a clock ≥ `LIME_STALE_DAYS_WITHIN_HORIZON`. Update the published lens artifact.

## F-06 (Medium) — Harvest parity and stone double-count

**Where:** `src/farmbench/engine/crop-completion-harvest.ts` (`gradingFactor` includes `stoneQualityFactor`; `harvestedQuantity` also multiplies `(1 - stoneDockage)`); `src/farmbench/engine/crop-zone-commit.ts` (`valueFactor` omits `soilGradingQualityFactor`; `stoneDockage` only reaches `crop-zones.ts#zoneHarvestYieldPerAcre`).

**Problem:** On whole-field harvest, potato at stone load 3 pays `0.18` dockage on quantity **and** an `0.82` stone-quality factor on value (~33% total); zoned harvest pays only the quantity dockage and drops compaction/lime/stone-quality factors from the value factor. The same field state settles differently by harvest path.

**Fix:** Choose one settlement channel for stone dockage (quantity OR value), apply it through `soilGradingQualityFactor` or the quantity factor consistently, and route zoned harvests through the same `soilGradingQualityFactor` call. Add a whole-field vs zoned parity test.

## F-07 (Medium) — Lime re-test timestamp mismatch

**Where:** `src/farmbench/tools/registry/observe.ts` (uses `lastTest.sampledAt` and sorts by `sampledAt`); `src/farmbench/engine/crop-completion-harvest.ts` (uses `field.soilTests?.at(-1)?.availableAt`); `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` (uses `availableAt`).

**Problem:** A test sampled before a lime application but available after it counts as a retest in settlement and observation, but not in `get_soil_report` (or vice versa for `.at(-1)` ordering). The same tick can show `limeStale` differently between the read and the settled value.

**Fix:** Introduce one shared helper to select the latest qualifying soil-test ordinal (preferring `availableAt` everywhere, or `sampledAt` everywhere), and use it in all three callers. Add a test with sampled-before / applied-mid / available-after.

## F-08 (Low) — Stale-lime window is narrow within 365 days

**Where:** `src/farmbench/engine/soil-grading.ts#LIME_STALE_DAYS_WITHIN_HORIZON` (274 days), `limeStaleStatus`.

**Problem:** A fresh lime application in year 0 can only go stale on day ≥ 275 if applied on day 1. A normal seed-1 harvest around day 250–280 sits near or inside the window; there is no prior-year lime seam in year 0, so the stale drag is unusual to observe. `lat.md/crops.md#Soil` does not state this narrow reachability.

**Fix:** Document the within-horizon behavior and expose a `daysUntilStale` / `applicationAgeDays` field in the `get_soil_report` lime object and observation so an agent can see when the ceiling will bite.

## F-09 (Low) — Docs and provenance gaps

**Where:** `lat.md/crops.md#Soil` (no stone/compaction uplift paragraph), `lat.md/enterprise-economics.md` (only brief mention), `src/farmbench/engine/soil-grading.ts#soilClassYieldTableProvenance` (`evidenceStatus: 'untracked'`).

**Problem:** The agent-facing docs under-describe stone load, stone picking, dockage, and the compaction uplift thresholds; `get_soil_report` and observation flag the class table as `untracked` / `external-review-pending`.

**Fix:** Add a dedicated "Soil grading" section to `lat.md/crops.md` (class table, compaction uplift thresholds, stone dockage/damage/pick, lime staleness) with links to the authorities, and update provenance once the external review completes.

## Notes

- Prior report contents were replaced: this run re-derives findings from the current tree.
- Runtime probes were executed with `seed=1`; no live model provider was called. A full 365-day scripted run did not finish within the probe budget, so no 365-day profit claim is made beyond the fixed-seed lens result.

## Implementation status

Implemented 2026-12-30 against the current tree. Targeted commands and results are in [verification.md](verification.md).

| Finding | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/crop-operations.ts#compactionAfterPass`, `src/farmbench/engine/soil-grading.ts#compactionUplift`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/observe-views.ts`, `tests/unit/engine/enh-slice-06.test.ts` | Wet base and uplift now share the reachable plant-available wetness basis (`>= 0.85`) instead of the unreachable 0.85 WFPS gate. `enh-slice-06` loam-at-field-capacity fixture (`waterMm = fieldCapacityMm`) asserts wet base + wet uplift + heavy forced pass delta; `soil-compaction` and `w8-environmental-readiness` pass. |
| F-02 | High | Implemented and verified | `src/farmbench/tools/registry/w3-read-tools.ts` (`recommend_lime` explicit `inputSchema` + snake/camel reads), `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | `recommend_lime {targetPh:6.8}`, `{target_ph, field_id}`, `{targetPh, bufferPh}` all return `OK` through `invokeTool`. `soil-nutrient-dispatcher` and `w3-read-tools` tests pass. |
| F-03 | Medium | Implemented and verified | `src/farmbench/tools/registry/observe.ts` (`get_soil_report` explicit `inputSchema` with `fieldId`/`field_id`) | `get_soil_report {field_id:'F-001'}` and `{fieldId:'F-001'}` return a single-field report (`fieldId: F-001`). `soil-nutrient-dispatcher` test passes. |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts` (`stonePick` hint), `src/farmbench/tools/registry/scheduler.ts` (`start_work_order` description) | Observation publishes `stonePick {enablingTool:'start_work_order', operation:'stone_pick', requiredMachineCapability:'stone_pick', requiredMachineKind:'stone_picker', machineOwned}`; runtime probe + `soil-nutrient-dispatcher` test confirm it surfaces. |
| F-05 | Medium | Implemented and verified | `src/farmbench/runner/lifecycle-drivers-environmental.ts` (`soil-class-ceiling-stones-farmer` lens) | Lens now varies `field.soilClass` (`A+` vs `C`), `field.stoneLoad`, `field.lime` (fresh vs day-1 stale), and soil N with `horizonDays: 365`. Fixed-seed 10-day replay passes with `navDeltaCents: 187457`, recorded here as the intentional delta change (reference artifact not regenerated). |
| F-06 | Medium | Implemented and verified | `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/crop-zone-commit.ts`, `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/harvest.ts` | Stone dockage is applied once via the shared `soilGradingQualityFactor` value factor on both whole-field and zoned harvest; quantity no longer double-counts it, and zoned value factor now routes through compaction/lime/stone quality. `enh-zoned-harvest-settlement` and `zoned-harvest-parity` stone test pass. |
| F-07 | Medium | Implemented and verified | `src/farmbench/engine/soil-test.ts#latestAvailableSoilTest`; used by `tools/registry/observe.ts`, `crop-completion-harvest.ts`, `observe-views.ts`, `observe-alerts.ts` | All four readers select the latest result-available test by `availableAt`. `soil-test.test.ts` regression covers sampled-before/available-after ordering and array-order independence. |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/soil-grading.ts#limeStaleStatus` (`daysSinceApplication`, `daysUntilStale`), `observe-alerts.ts` (`limeDaysUntilStale`, `limeApplicationAgeDays`), `lat.md/crops.md#Soil` | `get_soil_report` lime object exposes `daysUntilStale`/`daysSinceApplication`; observation exposes the same when lime is applied; docs describe the 274-day within-horizon window. Runtime probe confirms `daysUntilStale: 274`. |
| F-09 | Low | Implemented and verified | `lat.md/crops.md` (new `### Soil grading` section, corrected 0.75 window), `src/farmbench/catalog/source-register.ts`, `src/farmbench/catalog/provisional.ts`, `src/farmbench/engine/soil-grading.ts#soilClassYieldTableProvenance` | Added the soil-grading section (class table, wet compaction, stones, lime staleness); registered the five class-table constants with low confidence so provenance reports `provisional` instead of `untracked`. `soil-nutrient-dispatcher` provenance assertion passes. |

## Intentional reference changes

- `soil-class-ceiling-stones-farmer` lens delta is now `187457` (seed `1`, 10-day replay) because the careful/control arms now also vary `soilClass` and stale-lime state. The committed reference artifact was not regenerated, per the operator directive.
- `soil_class_yield_mult_*` constants are now registered in the catalog source/provisional registers, so provenance reads `provisional` (`external-review-pending`) instead of `untracked`.
