# Gate 4 — Propagating

A flower failure must reach real coupled entities: bees/hives, neighbouring fields through rotation pressure, shared cooler capacity, cutter crew, florist headroom and other held lots.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `manage_bees`, `create_harvest_work_order`, `manage_storage action=hold_flowers`, `settle_florist_demand`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/livestock/bees.ts#beesToolEntries` |
| Registration/availability predicate | Hive tools need an apiary seam; flower harvest needs the `flower_cutter` crew; holding needs a serviceable cooler. | `src/farmbench/engine/bees.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` |
| Handler | Bee contracts derive a pollination factor; harvest completion settles per cut; hold and florist settlement share the cooler gate. | `src/farmbench/engine/bees.ts`, `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`, `src/farmbench/tools/registry/market-channels.ts` |
| Engine mutation | A missed hive lowers stand quality and thus grade; a full cooler refuses a hold with `COOLER_FULL`; a settled cut consumes florist headroom. | `src/farmbench/engine/bees.ts`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate`, `src/farmbench/engine/flower-enterprise.ts#flowerDemandHeadroom` |
| Scheduler/Night caller | Night propagates stored-lot decay across all lots in the same hold and applies cooler energy. | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerOperatingCostCents` |
| Persisted state | `state.apiaryContracts`, `field.cropStand.cumulativeQuality`, `lot.storageStructureId`, `flowerDemand.settlements`. | `src/farmbench/engine/state/types.ts`, `src/farmbench/engine/flower-enterprise.ts#FlowerDemandState` |
| Observation/alert | spore/hive and cooler alerts carry cause, ids and enabling tools into `buildObservation`. | `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Add/pay a hive, build/repair a cooler, re-hold later, accept cull. | `src/farmbench/engine/infrastructure-assets.ts#buildFlowerCoolerStructure`, `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` |
| Buyer/disposal gate | One settlement per crop/year/day consumes shared headroom; a second call returns `ALREADY_SETTLED`. | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand:225` |
| Ledger/NAV settlement | Hive booking, cut labour, cooler energy and florist cash all post to one ledger. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Real coupling exists for bees (`src/farmbench/engine/bees.ts` maps `cut_flowers` to `light` and `sunflower_flowers` to `fs25_boosted`), cutter capacity (`src/farmbench/engine/scheduler/index.ts` assigns `flower_cutter`), cooler load (`src/farmbench/engine/infrastructure-assets.ts#flowerCoolerLoadBunches`) and florist headroom (`src/farmbench/engine/flower-enterprise.ts#floristDemandCapBunches`).

**MISSING — `cut_flowers` rotation spread:** `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1374` omits `cut_flowers`; `rotationPathogenPressure` therefore applies same-crop-only pressure, so a preceding `sunflower`/`dry_bean`/`sunflower_flowers` sclerotinia host cannot lower a successor cut-flower stand through the group seam. See F-CF-04.

**Partial — harvested lots bypass cooler occupancy accounting:** `src/farmbench/engine/harvest.ts#harvestToInventory:616` returns a lot with `storageQuality` but no `storageStructureId`; `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerLoadBunches:298` counts only lots with `storageStructureId === structureId`. A freshly cut lot therefore does not consume cooler capacity until an explicit `hold_flowers`, so contention cannot force that lot into `no_cooler`. See F-CF-03.

Verdict: Partially functional. Evidence class: source-verified.
