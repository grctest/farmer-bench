# Stage 3 - Application (soil test, inputs, fertilize, lime)

**Evidence basis:** rulesetId `realism_v1`; opening scenario `standard` (opening seed `''`); horizon 365 days / 1,460 ticks; run seed not fixed (source-only audit, no dispatcher probe).

**Verdict:** Partially functional.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `soil_test` (`src/farmbench/tools/registry/field-work.ts:1033`, phase `'*'`), `order_input` (`src/farmbench/tools/registry/inputs.ts:158`, `M/A/E`), `fertilise_field` (`field-work.ts:589`, `M/A/E`), `apply_lime` (`field-work.ts:608`, `M/A/E`). One entry each. | source-verified |
| Reachable | All are in the opening registry with no `prerequisite`. The canonical opening holds a layer herd (manure path) and $100,000 cash. The opening fleet has **no fertilizer spreader**; the catalog's only fertilize-capable machine is `lime_capable_spreader` ($24,000 purchase or $540/month lease, `src/farmbench/catalog/data/equipment.json`), and lime additionally needs the $600 `lime_spreader_kit` factory option (`src/farmbench/engine/machinery.ts:1244`). This is reachable but a real capital hurdle on 40 acres. | source-verified |
| Executed | `order_input` -> `placeInputOrder` (catalog/state pricing, next-morning delivery). `fertilise_field` -> `createFertilizerWorkOrder` -> `createOperationWorkOrder` -> `maybeActivateCropWorkOrder(requireRunnable)` -> completion `applyFertilizerWorkOrder`. `apply_lime` -> `createLimeWorkOrder` -> completion `applyLimeWorkOrder`. `soil_test` creates the record synchronously and settles the nitrate credit at Night. | source-verified |
| Effective | Fertilizer completion consumes reserved inventory, applies `fertilizerNutrientApplication` with `nitrogenRetentionEfficacyForOrder`, acidifies pH via `acidificationPhDelta`, and posts fertilizer/inventory. Lime consumes `lime` tons, applies `applyLime` over the treated share and posts. Soil-test nitrate credit settles through `settleSoilTestNitrateCredits` (called from `src/farmbench/engine/strip-trials.ts#settleStripTrialsNight`, which runs nightly in `src/farmbench/engine/finance-system.ts`). | source-verified |
| Observable | Rejections are specific (`RATE_ABOVE_MAX`, `EXPIRED_PRODUCT`, `INSUFFICIENT_INVENTORY`, `TOP_DRESS_CUTOFF`, `FALL_N_GATED`, `LIME_SPREADER_REQUIRED` with enabling tool). Booked results carry warnings and activation views. | source-verified |
| Settled | Ledger postings are balanced; fertilizer completion debits `fertilizer`/credits `inventory` (prepaid input), lime debits `fertilizer`/credits `inventory`; `order_input` is the cash leg; `soil_test` debits `professional_fees`/credits `cash` and updates `finance.cashCents` consistently. | source-verified |
| Repeatable | Work-order ids come from a persisted high-water sequence (`allocateWorkOrderId`); completion is order-id keyed so replay cannot double-charge. | source-verified |

## Trace

- `src/farmbench/tools/registry/field-work.ts` - `soil_test` handler (sampling conditions from state, worker binding, ledger), `fertilise_field`/`apply_lime` entries.
- `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` -> `src/farmbench/engine/input-market.ts#placeInputOrder`.
- `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` - rate ceiling (`fertilizerMaxRateLbPerAcre`), lot expiry, split-N notes, inventory reservation (`reservedInventoryQuantity`), top-dress gate, fall-N gate, work-order effect data.
- `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder` - spreader/kit gates, hopper loads, pH ceiling.
- Completion: `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder`, `#applyLimeWorkOrder`, `#nitrogenRetentionEfficacyForOrder`; `src/farmbench/engine/crop-completion.ts:1761`.
- Inventory authority: `consumeFertilizerInventory`; state lots from `ExtendedFarmSystems`/`inventory`.

## Findings

- **N29-M3 (Medium):** the urea rain-volatilization branch is unreachable at completion; `incorporationPlanned` is caller-trusted. See `findings-and-fixes.md`.
- **N29-M4 (Medium):** worn-spreader actual rate is disclosed but never settled; the planned rate is applied.
- **N29-M2 (Medium):** split-N stage tags are caller labels, not validated against the stand.
- **N29-L2 (Low):** the required-argument alternative omits `rateLbPerAcre`, which the handler reads.
- **N29-L6 (Low):** `soil_test` can apply the nitrate credit synchronously and the Night settlement can apply it again; currently unreachable because turnaround is at least one business day.
- Lime and fertilizer inventory are pre-paid through `order_input`, so no cash double-post exists between order and completion.
