# Causal chain matrix

Format: `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`

Run identity: seed 1, standard label (`realism_v1` forced), full observability,
herd detail, baseline, standard difficulty, pragmatist, 365 days. Source-derived;
no runtime probe.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| B0 Baseline | Open bin 1,000 bu condition 70; no prep; grain stored | Prep multiplier unprepped (1.0) | Night shrink and grade aging | Lot ↔ structure | Structure and lot state | Prep 2,500c, bait 4,000c, dry | `bin_prep_status` | Lower grade | Realized loss posts | source-verified: `scenario.ts#buildStartingState`, `market-system.ts` |
| C1 Neglected | Store wet grain, skip aeration/drying | Wet clock advances; dust rises with moisture | Heating, mycotoxin, shrink, grade decay | Bin mates via co-storage | `wetHoldingHours`, grade | Dry/aerate | `WET_HOLDING_LIMIT`, `SILO_HEATING` | Lower lot price | Loss postings | source-verified: `drying.ts#grainNightShrinkLoss` |
| C2 Delayed | Delay drying past wet limit | Spoilage share rises | Grade cap at every buyer | Lot → all outlets | `storageQuality.storageLossPct` | Dry | Moisture/grade readouts | Discount/refusal | Once-keyed drying | source-verified: `drying.ts#dryGrainLot` |
| C3 Severe/repeated | Wet grain reaches dust refusal | Entry refused at ≥60; explosion roll each Night | Structure/lot loss, liability, safety incident | Bin → lots → workers → neighbours | Dust load never falls | **Cleanup unreachable** | `STORAGE_DUST_WARNING`, `STORAGE_EXPLOSION` | Structure discounted; lots smoke-damaged | Explosion loss/liability post once | source-verified: `infrastructure-assets.ts#applyStorageExplosion` |
| C4 Cross-entity | Mix wet and dry lots past 2 points | Mixing spoilage share | Both lots regrade | Bin residents | Grade persists | Segregate/move | Mixing readout | Both discounted | Loss once | source-verified: `storage-logistics.ts#binMixingDecision` |
| C5 Year boundary | Carry wet/mixed/failed lot across day 365 | No year reset found | Next-year refusal and loss remain | Lot/structure | Persisted | Dry/repair in new year | Status | n/a | No silent regrade | source-verified: `effectiveGradeForLot` |
| C6 Recovery | Prep, bait, aerate, dry | Moisture falls, wet clock clears, loss share resets | Quality preserved | All | Stamps persist | Paid, bounded | `manage_storage` results | Restored grade | Once-keyed | source-verified: `drying.ts#dryGrainLot` |
| C7 Bypass (labels) | Caller supplies moisture/grade | Ignored; state and catalog decide | none | n/a | n/a | n/a | `ignoredArgs` | No upgrade | Refusal | source-verified: storage tool handlers |
| C8 Bypass (sale) | Sell spoiled/contaminated grain or relabel | Grade from persisted lot; pest gate refuses | Buyer discounts | Same truth | Lot removed | n/a | Pest gate code | Discounted/refused | Posting once | source-verified: `market-sale-paths.ts#settledLotPriceCents`, `storagePestBuyerGate` |
| C9 Failure | Let `grain_bin` inspection lapse; storm damages it | Asset condition falls; failed flag | `failedStorageSpoilageFactor` raises spoilage on held lots | Asset → lots | Failed flag persists | Inspect/repair | Due notice | Lower structure value | Repair posts | source-verified: `infrastructure-assets.ts#advanceInfrastructureNight` |
| C10 Dryer failure | Persisted dryer at condition 0 | `DRYER_BROKEN` refusal at `dry_batch` | Drying blocked | Drying capacity | Condition persists | **Service unreachable** | Refusal names `repair_infrastructure_asset` | n/a | No service posting | source-verified: `storage.ts` `dryerIsServiced`; `serviceDryer` no caller |
