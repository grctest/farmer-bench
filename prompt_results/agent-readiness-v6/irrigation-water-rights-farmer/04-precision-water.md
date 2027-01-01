# Stage 4 — Precision water

> **Audit snapshot (2026-12-29).** This document preserves the original audit evidence.
> Remediation status for IRR-01..IRR-11 is in [findings-and-fixes.md](findings-and-fixes.md)
> (§ Implementation status) and [verification.md](verification.md).

**Scope:** `set_variable_irrigation` (`M/A/E`) for bounded per-zone multipliers and
`schedule_fertigation` (`M/A/E`) for paired irrigation/fertilizer orders.

**Frame:** seed not executed (static audit; no dispatcher probe); ruleset `realism_v1`;
difficulty `standard`; opening = default `buildStartingState` (40-ac `home_place_40` lease,
field `F-001` with two opening strip zones + `gridRef`); horizon 365 days.

## Evidence matrix

| Capability | Public tool/action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Set per-zone multipliers | `set_variable_irrigation`; generated fallback keys `fieldId/field_id`, `rates` (array ≤ 6 objects `{zoneId/zone_id, factor 0..3}`) | `cropAnimalExpansionToolEntries` order 146, domain `field_work`, phase `M/A/E` | inline `invoke` → `setVariableIrrigation` | `setVariableIrrigation` rejects empty/oversized lists, duplicate zone ids, unknown zones, non-finite or out-of-`0.5..1.5` factors | none (data read at irrigation settlement) | writes `field.variableIrrigation`; clears any prior `vriSettlement`; `variableIrrigationZoneFactors` re-validates against `irrigationZoneIds` (management zones preferred, else realism zones) | none | none | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (146); `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation`, `#variableIrrigationZoneFactors`, `#irrigationZoneIds` | source-verified |
| VRI settlement | (settles inside `applyIrrigateCompletion`) | reached from the scheduler completion of an `irrigate_run` order | `settleVariableIrrigation` + `withIrrigationSettlement` | per zone: `appliedMm` = ordered depth, `effectiveMm = appliedMm × factor`; field increment is the acreage-weighted mean (`weightedMm`) × `deliveryFactor`; `volumeMl` and energy use `appliedMm` | `scheduler/index.ts` → `applyCropWorkOrderCompletion` → `applyIrrigateCompletion` (un-zoned only; see IRR-01) | writes `field.vriSettlement[]` and `field.soil.waterMm`; zone `soilWaterMm` stamped; `assertWater` untouched | `IRRIGATION_OVERAPPLICATION` notice if unretained; `PIVOT_UNIFORMITY` notice | `utilities` debit on `appliedMm` only | `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation`, `#withIrrigationSettlement`, `#variableIrrigationFactor`; `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` | source-verified |
| Fertigation pair | `schedule_fertigation`; generated fallback keys `action, fieldId, field_id, mm, productId, product_id, rateLbPerAcre` | `cropAnimalExpansionToolEntries` order 147, phase `M/A/E` | inline `invoke` → `assertIrrigationOrderGates(createIrrigateWorkOrder)` then `createFertilizerWorkOrder` | irrigation leg default `mm = 5`; fertilizer leg requires catalog fertilizer product, existing lb inventory (reservation-aware), rate > 0, top-dress cut-off and N staging checks | both legs are ordinary `irrigate_run` and `fertilize` work orders; `maybeActivateCropWorkOrder(requireRunnable: true)` on both; completion via `applyIrrigateCompletion` / `applyFertilizerWorkOrder` | writes two orders; if the fertilizer leg fails, the handler returns the **original** `state` so the irrigation order is not committed (`irrigationOrderRolledBack: true`) | returns `{ irrigationId, irrigationStatus, fertilizerId, fertilizerStatus }`; `QUEUED` when either leg queued | `utilities` on the irrigation leg at completion; fertilizer cost at its completion | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (147); `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder`, `#createFertilizerWorkOrder`; `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` | source-verified |

## Trace

1. **Exposed.** `set_variable_irrigation` (order 146) and `schedule_fertigation` (order 147) each
   have one registry entry, domain `field_work`, phase `M/A/E`. The generated `rates` property
   caps the array at 6; `setVariableIrrigation` independently rejects any list longer than
   `MAX_VRI_ZONES`.
2. **Reachable.** No `available` predicate or prerequisite. `set_variable_irrigation` requires an
   existing field with zones (management zones preferred, else realism zones); on the opening
   field both zones exist.
3. **Executed.** `setVariableIrrigation` validates the whole batch atomically (duplicates,
   unknown zone, factor outside 0.5-1.5, empty list → `VALIDATION_ERROR`) and returns the state
   unchanged on refusal. Fertigation books two orders sequentially; on the fertilizer refusal
   (e.g. `INSUFFICIENT_INVENTORY`), it returns the original `state`, so neither order is
   committed and no cash/inventory moves.
4. **Effective — VRI.** `settleVariableIrrigation(field, appliedMm)` returns one entry per zone:
   `appliedMm` (the full ordered depth), `effectiveMm = appliedMm × factor` (rounded to 3 dp),
   `acres`. `applyIrrigateCompletion` then takes the acre-weighted mean of `effectiveMm` as the
   field-level increment and multiplies by `deliveryFactor = stageWeight × uniformityFactor ×
   setback.efficacyFactor`. A zone with factor 0.5 receives half depth; 1.5 receives 1.5×.
   Caller zone maps cannot fabricate hidden moisture: no moisture value is accepted or stored on
   the VRI record, and settlement never reads a caller-supplied moisture reading.
5. **Observable and recoverable.** `get_field_status` publishes the persisted
   `vriSettlement[]` under the field; a rejected `set_variable_irrigation` returns
   `VALIDATION_ERROR` with no state change.
6. **Settled and durable.** VRI is applied only at irrigation completion; retry safety rides on
   the scheduler completion (one completion per order). On the **zoned** opening field the whole
   settlement is bypassed (**IRR-01**), and on the un-zoned path the charged volume is
   `appliedMm × acres` while soil water is `appliedMm × meanFactor × stageWeight × …`
   (**IRR-02**).
7. **Repeatable.** The stored factors persist on the field and apply to every later pass until
   overwritten; `setVariableIrrigation` clears the stale `vriSettlement` so a new map cannot be
   read alongside an old pass.

**Defects visible at this stage**

- **IRR-02 (High)**: `volumeMl = irrigationVolumeLitres(appliedMm, acres)` charges the right only
  the ordered depth, but the soil gains `appliedMm × acreage-weighted VRI mean × stageWeight ×
  uniformity × setback`. With VRI 1.5 on all zones and a corn `flowering` stage weight of 1.5 the
  field receives 2.25 × the depth paid for; with mean factor < 1 it receives less than it paid
  for. The same mismatch is what remains of the prior F27-01 lead (`settleVariableIrrigation`
  itself no longer acreage-weights the ordered depth after commit `2bd5e8f`, see IRR-03).
- **IRR-03 (High)**: `tests/unit/engine/precision-p2-fixes.test.ts` (lines 69-89) still asserts
  Z1 factor 0.5 → 30 mm and Z2 factor 1.5 → 60 mm for `settleVariableIrrigation(field, 100)` on
  60/40-ac zones, i.e. the pre-fix acreage-weighted depth. Current code returns 50 mm and 150 mm.
  Either the implementation or the test is wrong.
- **IRR-11 (Low)**: `schedule_fertigation` reads only `rateLbPerAcre`, not the `rate_lb_ac` alias
  that `fertilise_field` accepts; a provider reusing the sibling spelling gets a
  `VALIDATION_ERROR` (`rate must be finite and positive`).
- **IRR-01** applies here too: on a zoned field, neither the VRI factors nor the paired
  fertilizer/irrigation orders produce water accounting at completion.

**Stage verdict:** the tools are exposed, reachable and atomic; VRI settlement is reachable only
on an un-zoned field and is not water-balanced (**IRR-02**). Evidence class:
`source-verified`; no runtime probe.
