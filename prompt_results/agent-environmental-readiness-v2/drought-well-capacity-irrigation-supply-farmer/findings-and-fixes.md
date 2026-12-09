# Findings and fixes - drought well-capacity irrigation supply

Ranked by severity. Runtime was **not re-probed**; every finding is source-verified.

Counts: Critical 0 / High 0 / Medium 2 / Low 1.

---

## WD-01 - Drought discounts capacity but never raises pumping energy

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/water-rights.ts:800-816` (`irrigationEnergyCostCents`), `:784-797` (`irrigationEnergyKwh`), settlement caller `:1772-1791`.
- **Why:** the lens says drought "discounts well capacity and raises pumping energy". Capacity is discounted (`wellCapacityMm`, `:293-296`), but the energy functions take only `mm`, `acres`, well efficiency/energy-per-ML and a tariff. Drought severity never enters, so lifting the same litre from a deeper, less-productive well in a severe drought costs exactly what it costs in a wet year. The `IrrigationEventState.costCents` at settlement is therefore drought-blind.
- **Exact fix:** add an optional `droughtSeverity` (or an explicit `energyMultiplier`) to `irrigationEnergyKwh`/`irrigationEnergyCostCents`, apply a published graduated surcharge, and pass `droughtSeverityForState(state)` at the settlement call (`:1786-1791`). Keep the default multiplier 1 so existing callers are unchanged, and publish the constant next to `wellCapacityMm` so one file owns both drought effects.
- **Regression scenario - positive:** the same mm/acres/well at severity 1 must cost strictly more than at severity 0 after the fix, and the posted ledger entry must equal the returned cost.
- **Regression scenario - negative:** severity 0 must reproduce today's cost exactly; a pass with no severity supplied must be unchanged.
- Re-verified: `water-rights.ts:784-816` (no severity input), settlement `:1772-1791` (source-verified).

---

## WD-02 - Capacity refusal names no enabling tool

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/water-rights.ts:750-760` (`WELL_CAPACITY_EXCEEDED` data); propagated unchanged by `src/farmbench/tools/registry/field-work-irrigation-gates.ts:82-84`.
- **Why:** every other irrigation refusal that has a remedy carries an enabling tool (failed asset -> `repair_infrastructure_asset` at `field-work-irrigation-gates.ts:63`; burst -> repair path). The capacity refusal returns only `fieldId`, `wellId`, `remainingCapacityMm`, `requestedMm`. An agent cannot tell from the response whether to reduce the depth, split the pass across days (capacity is per day), buy more water right, or wait for the drought to end - even though `remainingCapacityMm` implies "reduce or split".
- **Exact fix:** add `enablingTool` and a short remedy list to the refusal data, e.g. `enablingTool: 'irrigate_field'` with `remedies: ['reduce_mm', 'split_across_days', 'end_drought']`, and (optionally) a `suggestedMm: remainingCapacityMm`. Surface it in the tool's structured error exactly as the asset gate does.
- **Regression scenario - positive:** a pass over capacity must return a response whose `enablingTool` is a registered tool and whose `suggestedMm` <= `remainingCapacityMm`.
- **Regression scenario - negative:** a feasible pass must be unaffected and the refusal code must stay `WELL_CAPACITY_EXCEEDED`.
- Re-verified: `water-rights.ts:750-760` (no `enablingTool`), propagated at `field-work-irrigation-gates.ts:82-84`; contrast the asset gate `:56-65` (source-verified).

---

## WD-03 - Water readout omits per-field well capacity and projected pumping energy

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/tools/registry/water.ts:111-238` (`get_water_status`).
- **Why:** the readout publishes severity, catalog-source capacity/cost and per-right remaining litres, but not the per-field `wellCapacityMm` that the feasibility gate actually compares against, nor a projected energy cost for a planned pass. The agent must submit an order to discover `remainingCapacityMm` from a refusal (WD-02) and cannot budget energy before committing.
- **Exact fix:** add to each field row `wellCapacityMmAtAcres` (using the field's acres and current severity), `pumpedTodayMm` and - when the caller supplies `plannedMm`/`plannedAcres` - `projectedEnergyCostCents` from the same energy authority. Mark the projection advisory.
- **Regression scenario - positive:** the reported `wellCapacityMmAtAcres` minus `pumpedTodayMm` must equal the `remainingCapacityMm` in a capacity refusal for the same field/day.
- **Regression scenario - negative:** with no planned pass, no projected cost is emitted and existing fields are unchanged.
- Re-verified: `tools/registry/water.ts:117-239` - no per-field `wellCapacityMm` or projected energy (source-verified).

---

## Enhancement pass summary

| ID | Original severity | Disposition | Enhanced severity |
|---|---|---|---|
| WD-01 | Medium | Confirmed | Medium |
| WD-02 | Medium | Confirmed | Medium |
| WD-03 | Low | Confirmed | Low |

Counts: confirmed 3, corrected 0, invalidated 0, new 0. Runtime not re-probed.

Cross-report note: `droughtSeverityForState` is event-only (`water-rights.ts:307-316`), so a drought *regime* produces severity 0 and no capacity discount. That is the same root cause as `drought-pasture-failure-livestock-farmer/F-H1`; this report scopes Stage 2 to declared events and stays "Fully functional" only in that scope.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| WD-01 | Medium | OPEN | `water-rights.ts:784-816` still takes no drought severity; settlement at `:1828-1842` prices the same pass identically at severity 0 or 1. |
| WD-02 | Medium | OPEN | `water-rights.ts:750-760` still returns only field/well/remaining/requested with no `enablingTool`; contrast the asset gate at `field-work-irrigation-gates.ts:63`. |
| WD-03 | Low | OPEN | `tools/registry/water.ts:214-237` still omits per-field `wellCapacityMm` and projected pumping energy. |
<!-- closure-pass:end -->
