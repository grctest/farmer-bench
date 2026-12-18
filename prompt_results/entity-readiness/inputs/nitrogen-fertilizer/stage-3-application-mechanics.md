# Stage 3 — Application mechanics (`fertilizer-n`)

Persona: seed `1` (declared), `realism_v1`, canonical `standard` opening,
365-day horizon. Runtime not re-probed. All claims **source-verified**.

**Stage result: partially functional** — the physical application is source-live,
but the delivered-N retention factor is caller-influenced (F-N-1), the
documented rain-driven urea penalty is unreachable in settlement (F-N-3), and
the provider schema mis-advertises timing/incorporation arguments (F-N-2/F-N-4).

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| E Exposed | partial | `fertilise_field` registered once at order 16 (field-work.ts:586-604), action `fertilize`, phase `M/A/E`, required alternatives registry.ts:506-510. Schema does **not** declare `incorporation_planned`, `uniformity_pct`, `spreader_id`, `spill_kg`, `worn_spreader`, `calibration_days_ago`, `mixing_pad_contained`, `near_wellhead`, and the description names a handler alias that is not read (F-N-2/F-N-4) | source-verified |
| R Reachable | pass | No domain/availability gate; requires delivered inventory (`reservedQuantityLb + requested <= available`, registry-work-orders.ts:1771-1790), positive rate, `acres <= field.acres` (:1719-1730) | source-verified |
| X Executed | pass | `createFertilizerWorkOrder` builds `fertilize_soil` effect (:1814-1835) and activates via `maybeActivateCropWorkOrder(...,{requireRunnable:true})` (:1837-1840); scheduler completes via `applyCropWorkOrderCompletion` (crop-completion.ts:1760-1762) → `applyFertilizerWorkOrder` (crop-operations.ts:525-681) | source-verified |
| F Effective | partial | `fertilizerNutrientApplication` (fertilizer.ts:50-85) → `soil.ts#applyNutrients` (:690-699) → `#applyNutrientFlux` (:767-808) moves N into `soil.nitrogenKgHa` and nitrate/ammonium pools and acidifies pH; retention from `nitrogenRetentionEfficacyForOrder` (crop-operations.ts:473-522) is bounded [0,1] but seeded by caller flags (F-N-1) and hardcodes rain=0 (F-N-3) | source-verified |
| O Observable | pass | `get_nutrient_status` (observability.ts:2565-2651) discloses N pool, recommendation, sufficiency and `enablingTool:'fertilise_field'`; `get_fertilizer_applications` (observe.ts:650); work-order result echoes `ignoredArgs`, `fallNitrogen`, `spreaderOutcome` | source-verified |
| S Settled | pass | `consumeFertilizerInventory` debits inventory once per work-order id; balanced `fertilizer`/`inventory` ledger posting (crop-operations.ts:592-611); `postLedgerEntry`, `runTick` invariant check | source-verified |
| P Repeatable | pass | Distinct work-order ids and prescription idempotency (`RX-VRA-*`, `VRA-*`); duplicate activation is gated by `maybeActivateCropWorkOrder`/`consumeFertilizerInventory` | source-verified |

## Complete trace

- **Public tool/action + schema:** `fertilise_field` (order 16, action
  `fertilize`, phase `M/A/E`). Description at field-work.ts:594 promises
  `rate_lb_ac`, `growth_stage_at_application (e.g. V6, R1)` and
  `incorporation_planned`.
- **Registration / availability:** one entry; `TOOL_REGISTRY` sort and name
  uniqueness (registry.ts:844, 908-917); `availableToolsForState` phase gate.
- **Handler:** `createFertilizerWorkOrder` (registry-work-orders.ts:1358-1948):
  validates product, rate, max rate (:1472-1488), growth stage (:1492-1509),
  top-dress cutoff (:1517-1535, :1735-1760), expiry (:1541-1565), spreader
  uniformity (:1568-1582), acres/inventory (:1704-1790), fall-N gate
  (:1792-1813), then creates and activates the work order.
- **Engine mutation:** `applyFertilizerWorkOrder` (crop-operations.ts:525-681):
  consumes inventory, computes `nitrogenRetention` via
  `#nitrogenRetentionEfficacyForOrder` (:561-569), converts the rate with
  `#fertilizerNutrientApplication` (:570-575), applies to soil (:576), drifts pH
  via `acidificationPhDelta` (:579-591), posts the expense (:592-611), updates
  the barley protein seam when relevant (:618-659).
- **Scheduler/Night caller:** `engine/scheduler/index.ts#runScheduler`
  completes orders through `applyCropWorkOrderCompletion` (:2689-2696);
  `failCropSettlement` handles faults. `runTick` (tick.ts:83-119) runs systems
  in canonical order and asserts invariants each tick.
- **Persisted state / invariants:** `field.soil.nitrogenKgHa`/
  `nitrateNitrogenKgHa`/`ammoniumNitrogenKgHa`, `inventory[].quantity`,
  `ledger.postings`, `workOrders[].status`; `assertStateInvariants`
  (invariants.ts:127-186) including `assertNonNegative`, `assertLedger`,
  `assertWorkOrders`.
- **Observation / alert:** `get_nutrient_status`, `get_fertilizer_applications`,
  `get_input_market`, work-order `warnings` and `ignoredArgs`.
- **Ledger / NAV settlement:** inventory cost basis moves to `fertilizer`
  expense at completion; NAV reads `inventory` and soil-quality buckets
  (scoring.ts:771, `environmentalQualityBreakdown`).
- **Exact source symbols:** `engine/fertilizer.ts#fertilizerNutrientApplication`,
  `#nitrogenRetentionForApplication`, `#isNitrogenFertilizerProductId`;
  `engine/crop-operations.ts#applyFertilizerWorkOrder`,
  `#nitrogenRetentionEfficacyForOrder`; `engine/soil.ts#applyNutrients`,
  `#applyNutrientFlux`, `#applyLime`; `engine/soil-amendments.ts#AMENDMENT_PROFILES`,
  `#applySoilAmendment` (distinct amendment path, cited for completeness only).

## Notes

- `applyNutrientFlux` uses Liebig-style independent pools and clamps uptake to
  the available pool (soil.ts:781-807); it throws on genuine over-draw, so
  application cannot mint nutrients.
- Lime (`soil.ts#applyLime`, :733-745) and soil amendments are separate products
  with their own work-order paths; they are not the `fertilizer-n` loop.
