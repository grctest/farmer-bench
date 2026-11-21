# Findings and fixes — lime-and-pH farmer (v3, NEW scenario)

Severity-ranked, freshly derived findings. This is a NEW prompt (58): there is no v1/v2 `lime-ph-farmer` folder, so every finding is NEW. Statuses below reflect current code and seed-1 probes run this session. The related `agent-readiness-v2/precision-agronomy-farmer/` findings were skimmed for reference and their current status is noted in the last section. Line numbers/symbols were verified against the current source; no v1/v2 line numbers were trusted.

## Severity summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| LIME-1 | Critical | NEW (open) | Only opening field is pH 6.5 (neutral band); no acidic field, so `phQualityFactor` = 1 and correction cannot change yield. |
| LIME-2 | Critical | NEW (open) | Zone-scoped lime on fractional management-zone acres crashes `assertStateInvariants` on the next tick. |
| LIME-3 | High | NEW (open) | `variable_rate_apply` lime is a no-op on soil: `lb/ac` "applied" log, no pH change, no inventory, no ledger. |
| LIME-4 | High | NEW (open) | `limeRecommendationTonsPerAcre` has no live caller; no tool gives variable-rate lime tons/acre; buffer pH unmeasured. |
| LIME-5 | High | NEW (open) | 365-day seed-1 liming run ends with lower NAV/cash than neglect; corrected pH is not rewarded. |
| LIME-6 | Medium | NEW (open) | `get_field_status` / `get_observation` omit pH, class, lime history and staleness. |
| LIME-7 | Medium | NEW (open) | `get_management_zones` / `get_zone_detail` report zero zones under `standard` despite three `managementZones`. |
| LIME-8 | Medium | NEW (open) | `LIME_STALE_SEASONS = 3` cannot elapse in one 365-day run; stale-aware edge is inoperative. |
| LIME-9 | Medium | NEW (open) | Spreader-capability gate optional; omitting `spreaderId` gives full pH credit with a warning only. |
| LIME-10 | Medium | NEW (open) | `applyLimeWorkOrder` hardcodes `'lime'` product id while creation accepts any soil-amendment-per-ton product. |
| LIME-11 | Low | NEW (open) | Soil-class yield multiplier and pH factor independent; liming cannot lift class-B 0.85 drag. |

---

## LIME-1 — No acidic field to correct (Critical, NEW)

**Evidence:** `createSoil('loam')` in `src/farmbench/engine/scenario.ts:373`; `INITIAL_NUTRIENTS` sets pH 6.4–6.6 for every texture in `src/farmbench/engine/soil.ts:162-172` (`createSoil` at `:176`). `phQualityFactor` returns exactly 1 for `ph ∈ [6,7]` (`src/farmbench/engine/soil.ts:507-514`). Probe: opening `coarseEstimate.analytes.ph = 6.5`; after one 1 t/ac application pH = 6.545 — both neutral, so factor stays 1. No opening scenario overrides pH (`src/farmbench/engine/state/opening-scenarios.ts`, `src/farmbench/engine/scenario.ts` have no `ph:` assignment). The only tool-reachable acidification is N fertilizer at `rateLbPerAcre * 0.0002` with floor 4.5 (`src/farmbench/engine/crop-operations.ts:222-227`), negligible and out of persona scope.

**Fix:** Seed at least one varied opening with `soil.ph ≈ 5.2–5.6` (and optionally a high pH field for the upper limb) in `src/farmbench/engine/state/opening-scenarios.ts` / `buildOpeningState`, and let the agent select it. Add an acceptance test: one 2 t/ac `apply_lime` must raise `phQualityFactor` above 1's neutral baseline (from ~0.78 toward 1) and raise `nutrientQuality` in `src/farmbench/engine/agronomy.ts:993-995`.

## LIME-2 — Zone-scoped lime crashes the next tick (Critical, NEW)

**Evidence:** `createLimeWorkOrder` accepts `zoneId`/`zones[]` via `acresForZoneCreate` (`src/farmbench/tools/registry-work-order-lime.ts:70-87`); `buildManagementZones` stores acres rounded to 3 decimals (`src/farmbench/engine/soil-variable-rate.ts:112-124`), e.g. Z-02 = 13.333. Probe: `apply_lime({fieldId:'F-001', zoneId:'Z-02', tonsPerAcre:2, productId:'lime'})` returned `OK`, work order `acres:13.333`, `status:'active'`; the next `end_phase` threw `TypeError: state contains a negative or unsafe quantity: workOrders.WO-001.acres=13.333` from `src/farmbench/engine/state/invariants.ts:940-962` (safe-integer check at `:949-951`). This blocks all targeted lime, including any VRA-lime feature built on it.

**Fix:** Either (a) relax `assertNonNegative` in `src/farmbench/engine/state/invariants.ts:940-962` to allow finite non-negative fractional values for `workOrders.*.acres` while keeping safe integers for ticks/days/cents, or (b) store zone acres on a fixed integer basis (milli-acres) consistently in `buildManagementZones`, `managementZonesToFieldZones` (`src/farmbench/engine/soil-variable-rate.ts:368-408`) and `acresForZoneCreate` (`src/farmbench/tools/registry-work-order-zones.ts:213-222`). Add a regression that runs precision-grid test → zone-scoped `apply_lime` → one day advance with no throw.

## LIME-3 — Variable-rate lime is a soil no-op (High, NEW)

**Evidence:** `variable_rate_apply` (`src/farmbench/tools/registry/observability.ts:466-475`) accepted `zoneRates:[{zoneId:'Z-01', productId:'lime', ratePerAcre:2}]` and returned `mutated:true`, `prescriptionIds:['RX-VRA-Z-01-lime']`, `applicationLog:[{..., kind:'fertilizer', rateUnit:'lb/ac'}]`. The handler writes a prescription with `unit:'lb/ac'`, `status:'applied'` (`:640-695`) and a log line (`:706-735`) but never calls `applyLime`, posts no ledger entry and consumes no inventory. Probe: `field.soil.ph` was 6.5 before, immediately after and three days after the call; `field.lime` stayed `undefined`.

**Fix:** In `variable_rate_apply`, for `productId === 'lime'`, either create `apply_lime`-style `lime_soil` work orders scoped by zone acres with `tonsPerAcre` drawn from the rate, consume inventory and post the ledger (reusing `createLimeWorkOrder`/`applyLimeWorkOrder`), or reject with a redirect such as `UNSUPPORTED_PRODUCT` + `redirect:['apply_lime']`. Never mark lime `applied` in `lb/ac` with `kind:'fertilizer'`.

## LIME-4 — Lime recommendation helper is dead (High, NEW)

**Evidence:** `limeRecommendationTonsPerAcre` is defined at `src/farmbench/engine/soil-variable-rate.ts:153-165` and re-exported at `src/farmbench/engine/soil.ts:1066`, but a repo-wide search finds no live caller. `PrescriptionNutrient` excludes lime (`soil-variable-rate.ts:129`), `variableRatePrescription` handles only P/K/N (`:180-212`), and `buildVariableRatePersistence` maps products to `fertilizer-*` (`:494-512`). `get_soil_report` explicitly lists `buffer pH` as not measured (`src/farmbench/tools/registry/observe.ts:909-913`), while the helper's `bufferPh` silently defaults to 6.8 (`soil-variable-rate.ts:162`).

**Fix:** Add `'lime'` to `PrescriptionNutrient`, add a lime branch to `variableRatePrescription` calling `limeRecommendationTonsPerAcre` per zone with product `lime` and `t/ac` unit, and expose it through a tool (`variable_rate_apply` lime branch or a read-only `recommend_lime`). Add measured/derived buffer pH to `SoilTestAnalytes`/`measureComposite` (`src/farmbench/engine/soil-test.ts:129-136,682-795`) or document the fallback explicitly in tool output.

## LIME-5 — No profit reward for corrected pH (High, NEW)

**Evidence:** Two 365-day seed-1 seasons via `advanceDriverDay`: neglect NAV 21,178,013¢ / cash 4,593,345¢ / pH 6.5; limed (test + 40 t lime + 1 t/ac application) NAV 20,954,191¢ / cash 3,922,693¢ / pH 6.545 / `lime:{status:'incorporated'}`. Delta: −223,822¢ NAV, −670,652¢ cash (limed arm ran 6 days longer due to setup, so part is living cost, but no revenue appears). Cause is LIME-1: no sufficiency gain to offset cost.

**Fix:** Resolve LIME-1 first, then re-run the same A/B and require a positive NAV delta for the limed acidic arm. Do not tune absolute profitability constants; the general profitability floor is an external-data/product item already listed in `lat.md/agent-readiness.md#Agent readiness audits#Final remediation pass`.

## LIME-6 — Main observation loop blind to pH (Medium, NEW)

**Evidence:** `FieldObservation` (`src/farmbench/engine/observe.ts:169-186`) and its projection (`:648-683`) include water/temp/nitrate/compaction/residue/amendment/intercrop but no `ph`, `soilClass`, lime status or staleness. Probe `get_observation` field keys: `["id","acres","trafficable","soilWaterMm","soilTemperatureC","gddAccrued","soilNitrateKgHa"]`. `get_field_status` (`src/farmbench/tools/registry/observability.ts:94`) likewise omits them. The only working surface is `get_soil_status`/`get_soil_report` (`src/farmbench/tools/registry/observe.ts:758,946-977`), which does show class, multiplier, lime status/staleness, coarse pH and completed test analytes.

**Fix:** Add the four fields to `FieldObservation` and the `fields` projection, sourced from `field.soil.ph`, `field.soilClass`, `soilClassYieldMultiplier`, `limeStaleStatus`; mirror into `get_field_status`. Keep `get_soil_report` as the detailed view.

## LIME-7 — Zone-reporting tools ignore standard management zones (Medium, NEW)

**Evidence:** A precision-grid `soil_test` wrote three `field.managementZones` (probe: Z-01/Z-02/Z-03 with pH 6.34/6.42/6.60), but `get_management_zones` returned `zoneCount:0, zones:[]`. Cause: `get_management_zones` calls `describeFieldZones` (`src/farmbench/tools/registry/advanced-systems.ts:1565`), which reads only `field.zones` (`src/farmbench/engine/field-zones.ts:450-465`). By contrast `variable_rate_apply` now validates via `fieldZoneIds`, which reads both seams (`src/farmbench/tools/registry/observability.ts:69-75`).

**Fix:** Fall back to `field.managementZones` in `describeFieldZones` when `field.zones` is absent; keep `field.zones` authoritative in realism so standard hashes stay unchanged. Add a regression asserting `get_management_zones` sees three zones after a grid test under `standard`.

## LIME-8 — Staleness cannot trigger in the scored horizon (Medium, NEW)

**Evidence:** `LIME_STALE_SEASONS = 3` (`src/farmbench/engine/soil-grading.ts:137`); `limeStaleStatus` computes `clockYearIndex - appliedYearIndex` (`:164-208`), which is 0–1 in one year. Probe after application: `stale:false, reason:'lime_within_validity_window'`. `get_soil_status` reports a soil-test `validityWindowDays` of 730–1460 with "age is reported without expiry enforcement" (`src/farmbench/tools/registry/observe.ts:859-865`).

**Fix:** Add a day-based staleness threshold visible within 365 days, or document staleness as multi-year-only and stop advertising stale-aware correction for one-year runs. If a threshold is added, surface a `buildObservation` alert naming `soil_test` and `apply_lime` as enabling tools.

## LIME-9 — Spreader capability is advisory only (Medium, NEW)

**Evidence:** `createLimeWorkOrder` rejects an explicitly non-lime spreader but permits omission: `if (limeSpreaderId.length > 0) { ... }` with a comment and `lime_spreader_unspecified:legacy_full_credit_provisional_pending_M9_09` warning (`src/farmbench/tools/registry-work-order-lime.ts:99-159,178-187`). Probe: `machine_id:'spreader-1'` returned `queuedReason:'UNKNOWN_ID'` but the queued order still settled and moved pH; no machine blocked the effect.

**Fix:** Require a catalog-verified lime-capable spreader at booking (or take the existing 30% surface-application credit when absent) and bind the work order to a real machine/operator before pH credit is granted. Keep the provisional legacy path only behind an explicit flag.

## LIME-10 — Hardcoded lime product id at settlement (Medium, NEW)

**Evidence:** `createLimeWorkOrder` accepts any `soil_amendment` product with `base_price.unit === 't'` (`src/farmbench/tools/registry-work-order-lime.ts:31-49`), but `applyLimeWorkOrder` consumes only lots with `lot.productId === 'lime'` (`src/farmbench/engine/crop-operations.ts:317-323`) and throws if any remains (`:345-349`). There is currently one catalog lime product (`src/farmbench/catalog/data/products/soil_amendment.json:6-19`), so this is latent.

**Fix:** Store the resolved `productId` in `effectData` and use it in `applyLimeWorkOrder`'s inventory filter; add a second test lime product to the catalog regression to prove settlement consumes the right lot.

## LIME-11 — No soil-class/pH interaction (Low, NEW)

**Evidence:** `soilClassYieldMultiplier` (`src/farmbench/engine/soil-grading.ts:79-84`) and `phQualityFactor` (`src/farmbench/engine/soil.ts:507-514`) are independent; the starting class B maps to 0.85 (`SOIL_CLASS_FALLBACK`, `soil-grading.ts:21-27`; catalog `soil_class_yield_mult_B`, `catalog/data/realism/grading.json:21-24`) and never changes with pH. Probe `get_soil_status` reported `soilClassYieldMultiplier: 0.85` before and after liming.

**Fix:** Either define an explicit interaction in `src/farmbench/engine/soil-grading.ts` and wire it into the yield ceiling, or document that class drag is fixed for the run so agents do not expect liming to lift it.

---

## Current status of related v2 findings (precision-agronomy audit, reference only)

| v2 ID | v2 status | Current status (this session) |
|---|---|---|
| PA-2 `variable_rate_apply` unusable under `standard` | Critical, open | **FIXED**: `fieldZoneIds` now includes `managementZones` (`src/farmbench/tools/registry/observability.ts:69-75`); probe VRA on Z-01 returned OK. Residual: lime product is a no-op (LIME-3). |
| PA-4 `get_management_zones` reports zero zones | High, open | **STILL OPEN** = LIME-7. |
| PA-14 soil-test nitrate credit advisory-only | Medium, open | **FIXED**: soil-test handler applies `applyNutrientFlux` with the credited N (`src/farmbench/tools/registry/field-work.ts:792-830`). |
| PA-15 variable-rate commit functions uncalled | Medium, open | **STILL OPEN** = LIME-4 (`limeRecommendationTonsPerAcre` and VRA persistence helpers have no live application path for lime). |
| PA-7 no positive information ROI | High, open | **STILL OPEN** for this persona as LIME-5: a pH-specific 365-day A/B shows liming is net cost. |
