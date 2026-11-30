# Gate 2 — Immediate and stateful

The first material consequence must change persisted stand, cut-counter, quality, inventory, demand or liability state, not merely emit a notice.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `plant_field`, `create_harvest_work_order`, `manage_storage action=hold_flowers`, `settle_florist_demand`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry/storage.ts#storageToolEntries` |
| Registration/availability predicate | Work orders bind a `flower_cutter` crew; `hold_flowers` and florist settlement are phase-gated `M/A/E`. | `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/tools/registry.ts#isToolAvailableInPhase` |
| Handler | `applyFlowerHarvestCompletion` is the single cut settlement site; `holdFlowers` is the single holding writer. | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`, `src/farmbench/tools/registry/storage.ts#holdFlowers` |
| Engine mutation | A cut increments `cutsThisYear`, mints a graded `bunch` lot, debits nutrient export and posts cut labour; a missed hive lowers `cumulativeQuality` through the bee path; a hold writes `storageStructureId`/setpoints. | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`, `src/farmbench/engine/bees.ts`, `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` |
| Scheduler/Night caller | `runTick` advances stands; Night applies stored-lot decay and cooler energy. | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | `florist_a/b/c/cull` on `lot.grade` and `lot.storageQuality.flowerQuality.grade`; vase life, turgor, damage, `cutsThisYear`, `flowerDemand.settlements`. | `src/farmbench/engine/flower-contract.ts#FLOWER_GRADES`, `src/farmbench/engine/flower-quality.ts#FlowerQualityState` |
| Observation/alert | `get_field_status` exposes grade, vase life and cut count; `flowerEnterpriseObservation` exposes budget and cull share. | `src/farmbench/tools/registry/observability.ts`, `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation` |
| Recovery action | A paid re-cut is only possible inside the next open window; re-holding rewrites setpoints from the live cooler only. | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`, `src/farmbench/tools/registry/storage.ts#holdFlowers` |
| Buyer/disposal gate | `isCull` excludes cull lots from florist cash; direct channels check `UNACCEPTED_GRADE` before cash. | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`, `src/farmbench/tools/registry/market-channels.ts` |
| Ledger/NAV settlement | Cut labour is booked by `postFlowerCutLabour` once per crop-year-cut key; florist cash posts a cash/crop_sales pair. | `src/farmbench/engine/labor.ts#postFlowerCutLabour`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Immediate-state proof: `src/farmbench/engine/crop-completion.ts:1375` computes `cutsThisYear = cutting.cutsThisYear + 1` and `:1394` mints `FL-<order.id>` with `unit: FLOWER_SALE_UNIT`, `grade: quality.grade`, and stamped holding setpoints; `src/farmbench/engine/flower-enterprise.ts:327` appends one settlement record with the sold/culled bunch counts. A warm hold is stateful through `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality:177`, which reduces `remainingVaseLifeDays` and raises `damagePct` before any sale sees the lot.

Non-state seam excluded: `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation` and `src/farmbench/tools/registry/diversification.ts#get_flower_enterprise_budget` are read-only views; they disclose but do not mutate.

Verdict: Fully functional. Evidence class: source-verified.
