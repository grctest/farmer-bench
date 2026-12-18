# Gate 4 - Propagating

Whether real callers reach later implements/harvesters, adjacent fields,
stored lots, buyers/field value, neighbours and shared capacity.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `harvest_field`, `sell_spot`, `settle_elevator`, `store_grain`, `start_work_order`, `activate_work_order`, `sell_machine`, `get_nav_breakdown`. |
| Registration/availability predicate | Harvest/market/storage/machinery domains; additional fields exist only after a land purchase/lease. |
| Handler | `registry-work-order-harvest.ts`; `markets-tool-sell-spot.ts`; `logistics.ts`; `storage.ts`; `machinery.ts`; `observability.ts`. |
| Engine mutation | `crop-completion-harvest.ts#applyHarvestCompletion` and `#postHarvestLedger` (stone dockage, rock damage, grading factor); `market-sale-paths.ts#settledLotPriceCents`; `storage-logistics.ts`; `crop-operations.ts#weedResistanceForOrder` (shared-machine carrier). |
| Scheduler/Night caller | Harvest scheduler completion; market/storage handlers; machinery Night passes. |
| Persisted state | Harvested `CommodityLot` quantity, value, grade, `bruisePct`; `fieldHistory`; `field.weedResistance`; stored lots; machine condition. |
| Observation/alert | Harvest quality readout; `weedManagementAlerts`; field status stone risk; machinery status. |
| Recovery action | Stone pick before harvest, weed pass, spray, drying/grading, repair. |
| Buyer/disposal gate | `settledLotPriceCents` at spot/direct/elevator/specialty/livestock outlets; donation, lien and collateral gates. |
| Ledger/NAV settlement | Harvest lot book value; sale cash; repairs; `environmentalQualityBreakdown` stone/compaction bucket. |
| Exact source symbol | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/crop-operations.ts#weedResistanceForOrder`. |
| Evidence class | source-verified |

**Verdict: PASS (bounded).**

Source-derived spread paths:

- Field -> harvested lot: `stoneDockage` reduces harvested quantity and
  `soilGradingQualityFactor` (which includes `stoneQualityFactor`) multiplies
  `settledValueFactor`; `bruisePct` is stamped on the lot and consumed by
  storage/post-harvest and sale paths.
- Field -> harvester: `rockIngestionOutcome` posts 25,000c repair and two days
  downtime without a trap; a stone-sensitive crop adds a seeded per-load
  damage charge (8,500c x load) and up to 6 condition points.
- Field -> next season: `weedSeedbank`, `stoneLoad`, `compaction` and
  `fieldHistory` persist; `rotationWeedPressure` and `soilMemoryYieldFactor`
  read them.
- Shared machine -> other field: an uncleaned machine carries a capped 20%
  share (max 0.3) of the prior field's resistance stamp to the next field.
- Shared capacity: one 75 hp tractor means a weed order and a stone order
  cannot bind the same machine; a breakdown consumes the cohort's crew hours.
- Field value: `environmentalQualityBreakdown` writes stone down up to 15% and
  compaction up to 20% of the soil-quality component.

Explicitly out of scope per the engine: off-farm spread to neighbours and water
bodies (`infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE`,
`#offFarmSpreadPolicy`). Cross-field spread is reachable only after acquiring a
second field; the opening has one.
