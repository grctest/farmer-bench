# 3. Application

## Scope

`soil_test` (`*`) for standard/precision-grid sampling and delayed results; `order_input` (`M/A/E`) for catalog fertilizer; `fertilise_field` (`M/A/E`) for product/rate/acres and staged N; `apply_lime` (`M/A/E`) for pH. Verify nutrient-basis conversion, inventory reservation/consumption, machine/operator activation, cash posting, and no caller-supplied nutrient credit or pool overwrite.

Evidence class: **source-verified** (current tree, 2026-12-29). Runtime probe: **not performed**.

## Persona configuration

Seed `scenario-crops-only`, ruleset `standard`, opening scenario `crops-only-year` (two-field corn/soybean, 365 days / 1,460 ticks). See [README.md](README.md).

## Evidence matrix

| Gate | Public tool / action (schema) | Registration & availability | Handler → mutation | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `soil_test` (`field_work`, action `soil_test`, phase `*`) | `fieldWorkToolEntries`; fallback schema admits `samplingMode`/`sampling_mode`, `zoneId` | validates field/zone; composes a `SoilTestRecord` | Night/clock gates availability | `field.soilTests[]`, unique id `ST-<field>-<year>-<day>-<n>` | returns pending text when unavailable | charges lab fee (composite count × $15) | `src/farmbench/tools/registry/field-work.ts` line 1072; `src/farmbench/engine/soil-test.ts#createSoilTestRecord` (line 355) | source-verified |
| Exposed | `order_input` (`inputs`, phase `M/A/E`) | `inputsToolEntries` | catalog-priced purchase | `dueDay`/`etaTick` delivery next morning | inventory lots | `NEEDS_INPUT_DELIVERY` when product not yet delivered | debits input expense, credits cash | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | source-verified |
| Exposed | `fertilise_field` (`field_work`, action `fertilize`, phase `M/A/E`) | `fieldWorkToolEntries` order 16; fallback schema admits rate/product/zone/growth-stage/incorporation/fall keys | `createFertilizerWorkOrder` | `maybeActivateCropWorkOrder(requireRunnable)` binds machine/operator or queues | `WorkOrderEffectData` (`productId`, `rateLbPerAcre`, `nitrogenForm`, `nitrogenRetentionFactor`, `growthStageAtApplication`) | warnings (`corn_underfed`, spreader uniformity, split-N), rejection codes | completion debits `fertilizer`, credits `inventory` | `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` (line 1406) | source-verified |
| Exposed | `apply_lime` (`field_work`, action `lime`, phase `M/A/E`) | `fieldWorkToolEntries` order 16.5 | `createLimeWorkOrder`; requires lime inventory + owned lime-capable spreader | activation binds spreader | `lime` work order, spreader loads reported | hopper-load count | completion debits lime inventory | `field-work.ts` line 617; `tools/registry-work-order-lime.ts#createLimeWorkOrder` | source-verified |
| Reachable | nutrient product basis | `createFertilizerWorkOrder` refuses non-`fertilizer`/non-`lb` products; `isFertilizerProductId` gates N/P2O5/K2O | — | — | — | `UNKNOWN_ID` / `VALIDATION_ERROR` | — | `src/farmbench/engine/fertilizer.ts#isFertilizerProductId` (line 21) | source-verified |
| Executed | rate ceiling | `fertilizerMaxRateLbPerAcre` refusal at order time; no silent clipping | `createFertilizerWorkOrder` | — | — | `RATE_ABOVE_MAX` with both rates | — | `registry-work-orders.ts` lines ~1531–1545 | source-verified |
| Effective | nutrient conversion | `fertilizerNutrientApplication` converts lb/ac → kg/ha, scales by treated area and `nitrogenRetentionFactor`; N stays N, P2O5/K2O converted to elemental | `applyFertilizerWorkOrder` at completion | completion handler | `field.soil.nitrogenKgHa` updated via `applyNutrients` | `get_nutrient_status` reads the new pool | inventory credited at completion | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` (line 50); `src/farmbench/engine/soil.ts#applyNutrients` (line 690) | source-verified |
| Effective | inventory reservation | `reservedInventoryQuantity` sums same-product `rateLbPerAcre` effects; order refuses with `INSUFFICIENT_INVENTORY`; completion consumes | `createFertilizerWorkOrder`; `applyFertilizerWorkOrder` | — | inventory lot quantity | refusal payload names requested/reserved/available | `fertilizer` debit / `inventory` credit at value | `registry-work-orders.ts` lines 1820–1838 | source-verified |
| Effective | no caller credit/pool overwrite | no N credit or soil pool is accepted from the caller; `priceCents`/`costCents` echoed as ignored; `fallPlan` is accepted by the fallback schema but neither read nor rejected (see N29-R1/V29-04) | — | — | — | ignored args echoed (prices) | — | `registry-work-orders.ts` lines 1412–1436, 1820; `input-schema-fallbacks.ts` line 1042 | source-verified |
| Observable | rejection/retry | validation returns a specific code without mutating state; `maybeActivateCropWorkOrder` keeps a chargeable proposal/queue view | — | — | — | `workOrderId`, `workOrderStatus`, `enablingTool: activate_work_order` | — | `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | source-verified |

## Trace

- **Soil test.** `soil_test` builds a seeded turnaround (`soilTestTurnaroundDays`, 1–3 business days) and stores `availableAt`; `soilTestResultAvailable` withholds the result until then, so the nitrate credit cannot be read early. Sampling conditions are derived, not caller-supplied.
- **Order then apply.** `order_input` prices from catalog and sets `dueDay`/`etaTick`; `fertilise_field` requires matching `lb` inventory, reserves `rate×acres`, refuses over-ceiling rates and over-inventory, then either activates (machine/operator present) or queues. Completion calls `applyFertilizerWorkOrder`, which converts the nutrient-basis rate via `fertilizerNutrientApplication` (lb/ac → kg/ha, P2O5/K2O → elemental P/K), multiplies by `nitrogenRetentionForApplication`, applies the result with `applyNutrients`, and posts `fertilizer`/`inventory` at consumed lot value.
- **Lime.** `apply_lime` creates a spreader-gated work order and reports hopper loads; completion calls `applyLime` (capped pH shift). No caller lime rate is trusted on the VRA path (`variable_rate_apply`) — it derives state pH.
- **Staged N.** `growth_stage_at_application` is validated against the closed set (`pre_plant`/`side_dress`/`top_dress`) and recorded for `splitNitrogenEfficacy` settlement; a lone pre-plant pass discounts and a second distinct stage restores full credit.
- **No caller overwrite.** No public handler accepts a nutrient credit or soil pool; `priceCents`/`costCents` are echoed as ignored. `fallPlan` is the one accepted-but-unhandled key (N29-R1).

## Stage verdict

**Partially functional** (source-verified).

- Exposed / Reachable / Executed: `soil_test`, `order_input`, `fertilise_field`, `apply_lime` are live, inventory-backed, machine/operator activated and ledger-posted.
- Effective: nutrient-basis conversion, retention multiplication and pool mutation are real; the fall-plan input is accepted but ignored, and the nitrate credit at order time differs from the readout (V29-04).


## Remediation note (2026-12-31)

The defects recorded above are implemented and verified — see [findings-and-fixes.md](findings-and-fixes.md) (Implementation status) and [verification.md](verification.md) (Remediation verification). Current-state verdict: fully functional.
