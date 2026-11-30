# Gate 2 — Immediate and stateful

The first material sunflower effect must change persisted stand, pollination, field, work-order or lot state, priced in pounds.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `plant_field` with `cropId='sunflower'`, `harvest` work order, `manage_bees` contract. | `tools/registry.ts#TOOL_REGISTRY`, `catalog/data/crops/sunflower.json` |
| Registration/availability predicate | Tool entries registered in `field_work`/`livestock`/`markets` domains; registry narrows by state. | `tools/registry.ts#availableToolsForState` |
| Handler | `applyPlantCompletion` writes `cropStand` with catalog GDD target 1200; harvest completion writes graded lots. | `engine/crop-completion.ts#applyCropWorkOrderCompletion`, `engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Engine mutation | `stageForStandGdd` and `advanceStandDayWithClimate` accumulate quality; `pollinationFactor` mutates daily quality; `beeHazardYieldFactor` scales `diseaseFactor`. | `engine/phenology.ts#stageForStandGdd`, `engine/bees.ts#pollinationFactor`, `engine/crop-quality.ts#beeHazardYieldFactor` |
| Scheduler/Night caller | Night agronomy pass advances stands and settles work orders by order id. | `engine/tick.ts#runTick`, `engine/agronomy.ts#createAgronomySystem` |
| Persisted state | `field.cropStand.cropId='sunflower'`, `cumulativeQuality`, `qualityHistory`, `lot.grade`, `lot.valueCentsPerUnit`. | `engine/state/field-state.ts`, `engine/state/storage-state.ts` |
| Observation/alert | Frost injury appears as `stand.frostDamagePct` alert; bee hazard stamped on `harvestReport.beeHazardLoss`. | `engine/observe-alerts.ts`, `engine/crop-completion-harvest.ts:1227` |
| Recovery action | Replant work order, corrective spray, drying/aeration. | `engine/timing-curves.ts#replantTriggered`, `engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | `settledLotPriceCents` reads persisted grade and state-derived market price. | `engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | `postLedgerEntry` debits seed/cash; `computeNav` marks standing crop via `growingCropValueCents`. | `engine/ledger.ts#postLedgerEntry`, `engine/crop-valuation.ts#growingCropValueCents` |

Pound accounting is source-verified: `sunflower.json#yield_ceiling` is 2,200 `lb/ac`, `base_price` is 25 cents per `lb`, and `crop-completion-harvest.ts:1184` computes `valueCentsPerUnit` from `crop.base_price.amount_cents` — no bushel conversion occurs on the sunflower path.

**MISSING — immediate head-rot mutation for sunflower:** `sclerotiniaDiseasePressure` is evaluated only under `crop.id === 'dry_bean'` (`crop-completion-harvest.ts:984-1002`); no `diseasePressure` or `US No. 2` grade stamp is written for an infected sunflower stand. F-SF-01.

**MISSING — immediate bird-damage mutation:** no symbol writes a bird-loss percentage into sunflower stand or `harvestReport`; `wildlife.ts#bird_netting` only records a control. F-SF-02.

Verdict: Partially functional. Evidence class: source-verified.
