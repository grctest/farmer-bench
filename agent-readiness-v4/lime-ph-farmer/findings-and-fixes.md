# Findings and fixes — lime-and-pH farmer (v4)

All findings re-derived from current source; v1/v2 had no folder, v3 was the baseline. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed).** Status: `FIXED`, `still-open`, with residual noted.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| LIME-1 | Critical | FIXED (partial) | Acidic soils reachable through land seams; opening still limed. |
| LIME-2 | Critical | FIXED | Fractional zone acres no longer violate invariants. |
| LIME-3 | High | still-open | VRA lime still no-op on soil pH. |
| LIME-5 | High | PARTIAL | Published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no pH band. |
| LIME-4 | High | FIXED (partial) | RX-LIME prescriptions generated; no direct recommend tool. |
| LIME-6 | Medium | FIXED (partial) | Observation has class/lime status but no pH. |
| LIME-7 | Medium | FIXED | Zone tools read management zones. |
| LIME-8 | Medium | still-open | Staleness horizon exceeds run. |
| LIME-9 | Medium | still-open | Spreader gate advisory. |
| LIME-10 | Medium | still-open | Hardcoded product id at settlement. |
| LIME-11 | Low | still-open | Class drag independent of pH. |

---

## LIME-1 (Critical) — FIXED (partial): acidic soil is reachable

`createSoil` now assigns texture-based pH 5.7-5.9 (`src/farmbench/engine/soil.ts:179-184,189-214`) instead of the v3 neutral 6.4-6.6. Land seams call it when adding fields (`src/farmbench/tools/registry/land-auctions.ts:67`; `src/farmbench/tools/registry/leases.ts:183,295,624`), and `phQualityFactor` returns below 1 outside `[6,7]` (`soil.ts:619`), so an acidic purchased/leased field gives liming real headroom. Residual: the canonical opening remains a fertile limed loam at pH 6.5 (`src/farmbench/engine/scenario.ts:45-55`), so a no-purchase run still has nothing to correct. **Fix (residual):** offer at least one acidic opening scenario, or a `get_soil_status`-driven opportunity naming `buy_land`/`apply_lime`.

## LIME-2 (Critical) — FIXED: fractional zone acres accepted

`assertNonNegative` now marks `workOrders.*.acres` as `fractionalLabels` (`src/farmbench/engine/state/invariants.ts:946-955`) and validates those with `Number.isFinite(value) && value >= 0` instead of `Number.isSafeInteger` (`:962-966`). Zone-scoped `apply_lime` on 3-decimal management-zone acres (`src/farmbench/tools/registry-work-order-lime.ts:70-87`) no longer throws the next-tick invariant error. FIXED.

## LIME-3 (High) — still-open: VRA lime is a soil no-op

`variable_rate_apply` (`src/farmbench/tools/registry/observability-variable-rate.ts:17-323`) still persists an approved rate as a prescription with `unit:'lb/ac'`, `status:'applied'` (`:225-228`) and an audit log, with note "apply via fertilise_field for this zone" (`:144-147`). It never calls `applyLime`, posts no ledger entry and consumes no inventory for `productId:'lime'`. **Fix:** add a lime branch that creates zone-scoped `lime_soil` work orders (reusing `createLimeWorkOrder`/`applyLimeWorkOrder`) with `t/ac`, or reject with `UNSUPPORTED_PRODUCT` + `redirect:['apply_lime']`.

## LIME-4 (High) — FIXED (partial): recommendations now persist

`limeRecommendationsByZone` (`src/farmbench/engine/soil-variable-rate.ts:173-200`) calls `limeRecommendationTonsPerAcre` (`:153-165`) per zone and is consumed by `buildVariableRatePersistence` (`:556-574`), which emits `RX-LIME-<zone>` prescriptions with `productId:'lime'` and `unit:'t/ac'`. Residual: no read-only tool exposes tons/acre directly, and buffer pH still silently defaults to 6.8 (`:162`). **Fix (residual):** add `recommend_lime` and expose derived/measured buffer pH in `SoilTestAnalytes`.

## LIME-5 (High) — PARTIAL: published flags verified; seed 1 unprofitable

`docs/reference/scripted-year-baseline.json` reports seed 1 **−478,835¢ `profitable:false`**, seed 2 **+945,707¢ `true`**, seed 3 **+1,469,650¢ `true`** — 2/3 profitable. `scripts/check-reference-year.ts:13` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the flag threshold; `:40-55` fails closed **both ways** when a published flag disagrees with recomputed profit, so an honestly flagged unprofitable seed 1 is allowed. `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. Only the publication half is fixed. **Fix:** add a seed-1 acidic-limed-vs-neglected regression requiring a positive NAV delta once LIME-3 is wired; no arbitrary constants.

## LIME-6 (Medium) — FIXED (partial): observation improved, pH still absent

The field observation view now carries `soilClass` (`src/farmbench/engine/observe-views.ts:1173`), water-filled pore space (`:1175-1176`) and `limeStatus` (`:1215-1217`); `get_soil_status`/`get_soil_report` remain the detailed pH view (`src/farmbench/tools/registry/observe.ts:946-977`). No `ph` key exists in the main observation projection. **Fix (residual):** add `ph` and lime staleness to the observation fields so the agent sees acidity before spending on fertility.

## LIME-7 (Medium) — FIXED: zones readable

`get_management_zones` (`src/farmbench/tools/registry/advanced-systems.ts:1563-1572`) now calls `describeManagementZoneSeam` (`:1629`), which reads both realism and precision-management zone seams; VRA validation also reads both (`src/farmbench/tools/registry/observability-variable-rate.ts:11-15`). FIXED.

## LIME-8 (Medium) — still-open: staleness horizon

`LIME_STALE_SEASONS = 3` and `LIME_STALE_DAYS = 1095` (`src/farmbench/engine/soil-grading.ts:191-193`); `limeStaleStatus` compares `yearIndex` deltas (`:222-235`), which cannot elapse in a 365-day run. **Fix:** add a day-based threshold inside the horizon and surface a `buildObservation` alert naming `soil_test`/`apply_lime`, or document staleness as multi-year only.

## LIME-9 (Medium) — still-open: spreader advisory

`createLimeWorkOrder` still permits omission with the `lime_spreader_unspecified:legacy_full_credit_provisional_pending_M9_09` warning (`src/farmbench/tools/registry-work-order-lime.ts:113-184`). **Fix:** require a catalog-verified lime-capable spreader or apply the existing surface-credit penalty at booking.

## LIME-10 (Medium) — still-open: hardcoded product id

`applyLimeWorkOrder` still filters lots with `lot.productId !== 'lime'` (`src/farmbench/engine/crop-operations.ts:329`) while work-order creation accepts any per-ton soil amendment. Latent until a second lime SKU exists. **Fix:** store the resolved product id in `effectData` and filter by it.

## LIME-11 (Low) — still-open: class drag independent of pH

`soilClassYieldMultiplier` (`src/farmbench/engine/soil-grading.ts:79-84`) and `phQualityFactor` (`src/farmbench/engine/soil.ts:619-624`) remain separate factors; liming cannot lift a class-B ceiling. **Fix:** define an explicit interaction or document class drag as fixed.

## v3 findings closed by applied fixes

LIME-1 (partial — acidic fields reachable), LIME-2 (fractional acres), LIME-4 (partial — RX-LIME prescriptions), LIME-5 (publication half only — PARTIAL, not FIXED), LIME-7 (zone tools), and the v2 PA-2/PA-14 carry-overs were re-confirmed. Retained still-open: LIME-3, LIME-8, LIME-9, LIME-10, LIME-11 and the LIME-1/4/5/6 residuals.

## Follow-up re-verification after the later commit

Re-scanned every still-open finding against the landed change set (consultation/soil, information, imagery, work orders, spatial, labor, power, core). **No additional lime finding was demonstrably closed:** `variable_rate_apply` still writes an `lb/ac` applied lime prescription with no inventory/ledger/pH change (`src/farmbench/tools/registry/observability-variable-rate.ts:225-228`); the observation view has soil class/lime status but no `ph` (`src/farmbench/engine/observe-views.ts:1173,1215-1217`); `LIME_STALE_SEASONS = 3`/`LIME_STALE_DAYS = 1095` remain (`src/farmbench/engine/soil-grading.ts:191-193`); spreader omission still gets full credit (`src/farmbench/tools/registry-work-order-lime.ts:184`); settlement still hardcodes `lot.productId !== 'lime'` (`src/farmbench/engine/crop-operations.ts:329`). New caveat: LIME-5 is PARTIAL — flags are truthful but seed 1 is unprofitable.
