# Findings and fixes — lime-and-pH farmer

All findings were re-derived from current source. Evidence class: **source-verified** unless noted. No runtime probe was performed. Severity: **Critical** (core-loop blocker / state corruption / harness crash / money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

Counts: **0 Critical · 1 High · 3 Medium · 3 Low**.

---

## LP-06 — High — No pH correction headroom at the canonical opening (economic impossibility)

**Finding.** `src/farmbench/engine/scenario.ts#startingSoil` (97–110) opens the only field at `ph: 6.5`. `src/farmbench/engine/soil.ts#PH_OPTIMAL_BAND = { min: 6, max: 7 }` and `#phQualityFactor` return `1` throughout that band; `src/farmbench/engine/nutrient-demand.ts#nutrientSufficiencyBand` is `min(nutrientQuality, phQuality)`. The persona's core act — lifting pH sufficiency — therefore has zero marginal yield effect at opening: applying lime moves pH 6.5 → ≤6.8, still inside the band, so the factor stays 1. Entry cost is large and fixed (spreader 2,400,000¢ + kit 60,000¢ + lime 3,500¢/t + 1,500¢/composite standard or grid 24,000¢), so a pH-only season cannot break even. Zone soils (`scenario.ts#openingZoneSoilsForField`) keep the same pH. Seed-varied openings only nudge water/N/machinery, not pH. This is a source-derived impossibility, not a runtime claim.

**Fix.** In `src/farmbench/engine/scenario.ts#startingSoil`, set a regionally realistic acidic pH below the band on at least the opening/leased field (for example `ph: 5.6`), keep zone pH offsets consistent, and publish the starting pH in `get_soil_report`. Update `lat.md/crops.md#Soil`/`enterprise-economics.md#Varieties and soil grading` to state the lime correction headroom explicitly. Do not change `PH_OPTIMAL_BAND` (that would alter all crops' settlement); change the opening condition only.

**Positive regression.** With opening pH 5.6, `phQualityFactor(5.6) ≈ 0.88`; a whole-field incorporated 2 t/ac `apply_lime` on F-001 moves pH to 6.8 and `phQualityFactor` to 1.0, and `get_nutrient_status.sufficiency` flips from `pH limited` toward `adequate`.
**Negative regression.** On an opening field at pH 6.5, the same `apply_lime` produces `expectedPhDelta > 0` but `phQualityFactor` unchanged at 1.0 and the "already in sufficiency band" warning; persona net profit stays non-positive.

---

## LP-02 — Medium — VRA lime cannot settle as one zone plan (`UNSUPPORTED_PRODUCT` redirect)

**Finding.** `src/farmbench/tools/registry/observability-variable-rate.ts#variableRateApply` (114–162) routes exact `lime` entries to `src/farmbench/tools/registry-work-order-lime.ts#createLimeVraWorkOrders`, which re-derives each zone's rate from `field.managementZones[].ph` and emits separate priced `apply_lime` work orders; `lime:*` returns `UNSUPPORTED_PRODUCT` with `redirect: ['apply_lime']`. The only persisted lime prescription builder, `src/farmbench/engine/soil-variable-rate.ts#buildVariableRatePersistence` (`RX-LIME-<zone>`, unit `t/ac`), is never called with `limeTargetPh` by the real grid-test path: `src/farmbench/tools/registry/field-work-advisory.ts#precisionGridPrescription` supplies only `nutrients: ['phosphorus','potassium']`. So `recommend_lime`/grid output cannot be applied as one zone plan, matching the still-open LP-02 lead.

**Fix.** In `src/farmbench/tools/registry/field-work-advisory.ts#precisionGridPrescription`, pass `limeTargetPh: LIME_VRA_TARGET_PH` (from `registry-work-order-lime.ts`) to `persistVariableRateToField` so an `RX-LIME-*` prescription is persisted with the grid zones. In `registry-work-order-lime.ts#createLimeVraWorkOrders`, prefer a matching persisted `RX-LIME-<zone>` line's `ratePerAcre` over re-deriving from zone pH, and keep the state-derived rate as a fallback; emit the matched prescription id in each zone result. Keep the `lime:*` `UNSUPPORTED_PRODUCT` redirect for non-exact product ids, but make exact `lime` settle the planned prescription when one exists.

**Positive regression.** After a completed `precision_grid` soil test, `get_zone_detail` shows `RX-LIME-Z-01` etc.; a single `variable_rate_apply` with exact `lime` entries produces one priced work order per zone whose rate equals the persisted prescription rate, and `summary.ok` equals the zone count.
**Negative regression.** A caller-supplied `ratePerAcre` for a `lime` entry is ignored (echoed in `ignoredArgs`) when a matched prescription exists; `lime:*` still returns `UNSUPPORTED_PRODUCT` with `redirect: ['apply_lime']`.

---

## LP-03 — Medium — `recommend_lime` / `apply_lime` lack a completed-soil-test precondition

**Finding.** `src/farmbench/tools/registry/work-order-lime.ts#createLimeWorkOrder` validates product, rate, acres, inventory, spreader kit and the pH ceiling, but never checks for a completed, result-available soil test. `src/farmbench/tools/registry/w3-read-tools.ts#recommendLimeTool` falls back to `field.soil.ph` with `basis: 'field soil pH (no completed soil test)'`. The persona's defining discipline — test first, then apply stale-aware lime — is therefore unenforceable: an agent can skip testing entirely and still book full pH credit.

**Fix.** In `createLimeWorkOrder`, before building the work order, require at least one `field.soilTest` with `soilTestResultAvailable(test, state.clock)` and a non-invalidated pH analyte; on failure return `PRECONDITION_FAILED` with `code: 'SOIL_TEST_REQUIRED'`, `enablingTool: 'soil_test'` and the field pH basis. Keep a documented, explicit override argument (e.g. `allowUntested: true`, echoed in `ignoredArgs` by default) for operators who want the legacy path. Add `SOIL_TEST_REQUIRED` to `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`/`DOMAIN_REJECTION_CODES`. Mirror the check in `recommendLimeTool` by labelling the field-pH basis `advisoryOnly: true` and adding `enablingTool: 'soil_test'`.

**Positive regression.** On a field with a completed test, `apply_lime` proceeds; on a fresh field with no test it returns `SOIL_TEST_REQUIRED` and no inventory/ledger/work-order mutation occurs.
**Negative regression.** A caller passing `allowUntested: true` still requires a live field and kitted spreader; passing a forged test id or `samplingConditions` does not satisfy the precondition.

---

## LP-07 — Medium — Surface-lime + tillage lands only ~0.2 pH shift but stamps `incorporated`

**Finding.** `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (1957–1971) upgrades `field.lime.status === 'applied_pending_incorporation'` by adding only `(6.8 - ph) * 0.2` to pH and then (1988–1995, 2030–2037) stamps `status: 'incorporated'`. `applyLimeWorkOrder` (739–752) credited only 30% of the rate for the surface pass. A surface 2 t/ac application (0.3 shift) followed by tillage reaches ~0.5 of the full gap, not 1.0, yet `get_soil_report`/`get_nutrient_status` report `incorporated` — a materially misleading status that overstates the correction on the sufficiency read. The in-code comment says "tillage incorporates pending lime toward full credit", which the arithmetic does not deliver.

**Fix.** In `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, derive the tillage bonus from the *original* surface rate rather than a fixed 0.2: recompute the full-credit target with `applyLime(soil, effectRateOfOriginalOrder)` and set the post-till pH to that target (bounded to 8.5), so surface+till equals a single incorporated pass. Only then set `status: 'incorporated'`. If the design intends a permanent partial-credit penalty, keep a distinct status such as `surface_partially_incorporated` and disclose the residual in `get_soil_report` instead of claiming `incorporated`. Update the comment and `lat.md/crops.md#Soil amendments and biologicals` to match.

**Positive regression.** Surface 2 t/ac (0.3 shift) then a till pass on pH 5.0 reaches 6.8 and status `incorporated`; `phQualityFactor` goes 0.7 → 1.0.
**Negative regression.** If the partial-penalty design is kept, status stays `applied_pending_incorporation`/`surface_partially_incorporated` and the read reports the residual pH gap rather than `incorporated`.

---

## LP-05 — Low — `staleAfterDays` never passed; three-season rule and payback disclosure unreachable; constant drift

**Finding.** `src/farmbench/engine/soil-grading.ts#LIME_STALE_SEASONS = 3`, `LIME_STALE_DAYS = 1095`, `LIME_AUDIT_HORIZON_DAYS = 365`, `LIME_STALE_DAYS_WITHIN_HORIZON = round(365 * 0.75) = 274`, and `#limeStaleStatus` only sets `usesThreeSeasonRule`/`paybackBeyondHorizon`/`disclosure` when `input.staleAfterDays === LIME_STALE_DAYS`. All current callers (`registry-work-order-lime.ts#createLimeWorkOrder`, `observe.ts#observeToolEntries`, `observe-alerts.ts#fieldDecisionProjection`, `crop-completion-harvest.ts#applyHarvestCompletion`, `observe-views.ts`) omit `staleAfterDays`, so the three-season branch and `PAYBACK_BEYOND_HORIZON` are dead. Separately, `lat.md/crops.md#Soil` describes the default window as `round(1.5 × 365)` (= 548) while the code uses `0.75 × 365` (= 274); the doc is inconsistent with the source. The 274-day within-horizon staleness itself *is* live and applies the 0.97 grading drag. This matches the "LP-01 only partial" note.

**Fix.** Add an explicit public read (e.g. `get_soil_report.lime.staleThreeSeason`) that calls `limeStaleStatus({... , staleAfterDays: LIME_STALE_DAYS})` and publishes `paybackBeyondHorizon`/`disclosure`, so the beyond-horizon rule is reachable as a disclosure without changing settlement. Align `lat.md/crops.md#Soil` with the code's `LIME_STALE_DAYS_WITHIN_HORIZON = 274` (or change the constant to the documented value if 548 was intended — note 548 exceeds the 365-day horizon and would make staleness unreachable, so prefer correcting the doc).

**Positive regression.** `get_soil_report` on a freshly limed field reports both `stale: false, reason: 'lime_within_validity_window'` (274-day window) and `staleThreeSeason.paybackBeyondHorizon: true` with the published disclosure.
**Negative regression.** A field limed >274 days ago with no qualifying retest reports `stale: true` and the 0.97 `limeStalenessYieldFactor` feeds harvest grading; the three-season disclosure does not by itself change settlement.

---

## LP-08 — Low — Soil-test nitrate credit applied immediately and gap-unbounded; documented night authority dead outside strip trials

**Finding.** `src/farmbench/tools/registry/field-work.ts#soil_test` (1267–1279, 1305–1312) applies `soilTestNitrateCredit(...).creditedKgHa` via `applyNutrientFlux` at submission when the result is available, with the full credited amount (not capped by `measuredKgHa - soil.nitrateNitrogenKgHa`) and without stamping `nitrateCreditSettlement`. `src/farmbench/engine/soil-test.ts#settleSoilTestNitrateCredits` is the gap-limited, once-stamped authority, but its only caller is `src/farmbench/engine/strip-trials.ts#settleStripTrialsNight` (333). On a farm with no strip trials, the documented "night nitrate-credit path" never runs, and the immediate path can over-credit the nitrate pool above the measured amount. This is a soil-test-stage defect; general N-rate management remains out of scope.

**Fix.** Remove the immediate `applyNutrientFlux` from the `soil_test` handler (keep the advisory `appliedNitrateCreditKgHa` in the response), and call `settleSoilTestNitrateCredits(state)` from the night soil/info pass (alongside `settleStripTrialsNight`) so the single stamped authority applies the gap-limited credit once. Alternatively, if immediate application is intended, call `settleSoilTestNitrateCredits` with the new test pre-stamped via the same helper and cap `creditedKgHa` at `max(0, measuredKgHa - soil.nitrateNitrogenKgHa)`. Add an invariant that a test with a positive `nitrateCreditSettlement` has `creditedKgHa ≤ measuredKgHa`.

**Positive regression.** A completed test with measured nitrate 55 kg/ha and soil nitrate 20 kg/ha raises soil nitrate to at most 55 once, with `nitrateCreditSettlement` stamped; a second night pass is a no-op.
**Negative regression.** A test whose nitrate analyte is invalidated returns `null` credit and leaves the soil pool unchanged; a replayed `soil_test` call does not double-apply.

---

## LP-09 — Low — `recommend_lime` does not declare `targetPh` required in the provider schema

**Finding.** `src/farmbench/tools/registry/w3-read-tools.ts#recommendLimeTool` requires a finite positive `targetPh` (`numberArg(input,'targetPh',NaN)` → `VALIDATION_ERROR`), but `recommend_lime` is absent from `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`, so `exportToolSchemas()` publishes no `required` entry for `targetPh`. A schema-driven provider can issue an empty call that passes schema validation and only fails in the handler. No alias `target_ph` is accepted.

**Fix.** Add `recommend_lime: [['targetPh']]` to `REQUIRED_TOOL_ARGS` in `src/farmbench/tools/registry.ts`; optionally add `target_ph` to the tool's per-tool keys in `input-schema-fallbacks.ts` and read it in `#recommendLimeTool` via `numberArg(input,'targetPh', numberArg(input,'target_ph', NaN))`. Keep `fieldId` optional (handler already defaults to `fields[0]`).

**Positive regression.** `exportToolSchemas()` shows `recommend_lime.inputSchema.required = ['targetPh']`; a call with `targetPh: 6.8` and a known field returns per-zone rows.
**Negative regression.** An empty call fails `validateToolArgs` with a named `/required/targetPh` path before the handler runs; a `target_ph` alias reaches the handler and is honoured.

---

## Resolved since prior audit (source-verified status changes)

- **LP-04 (was: lime inventory never reserved; two orders commit the same tons).** Current source reserves inventory through `src/farmbench/tools/registry-work-orders.ts#reservedInventoryQuantity`, which sums `order.acres × effect.tonsPerAcre` over all non-complete/cancelled/failed `lime_soil` orders; `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder` rejects `requestedTons + reservedTons > availableTons + 1e-9` with `INSUFFICIENT_INVENTORY`. `invokeBatch` applies calls in order, so an earlier reservation is visible to a later call. The reservation is derived from open work-order effect data rather than a dedicated field, which is sufficient for the stated failure mode. Prior claim is stale.
- **LP-01 / F-LP-05 (partial).** The within-horizon staleness window is live (`LIME_STALE_DAYS_WITHIN_HORIZON = 274` < 365), and `limeStaleStatus` + `limeStalenessYieldFactor` feed `soilGradingQualityFactor` in harvest settlement and field reads. Only the explicit three-season variant remains unreachable — tracked as LP-05 (Low) above.
- **Spreader-kit gate at binding/completion.** `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (lime branch) re-checks that the *bound* machine is the kitted spreader named in `effectData.spreaderId`, so a bare tractor or un-kitted spreader cannot execute a lime order. The booking-time check in `createLimeWorkOrder` is therefore not the only guard.
- **Hopper capacity.** `LIME_HOPPER_CAPACITY_KG = 400` is reported as a refill count (`hopperLoads = ceil(requestedTons*1000/400)`), not a whole-order limit; the work order covers the full requested acreage.
