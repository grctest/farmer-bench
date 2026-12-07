# Causal chain matrix

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | store dry grain, prep bin | prep stamp year:day | slow grade aging | buyers read grade | stamp year-scoped | re-prep 2,500¢ | `bin_prep_status` | normal grade | one storage post | source-verified |
| Neglected wet fill | `store_grain` wet lot, skip aeration | `wetHoldingHours` stamped | wet-bin spoilage 0.1%/h, heating | co-stored mates uplifted | clock persists | aerate/dry | `WET_HOLDING_LIMIT`, `SILO_HEATING` | sample grade at sale | Night posting + heating post | source-verified |
| Delayed drying | `dry_batch` late | partial batch dries, overflow stays wet | mixed moisture, grade cap | buyer dockage | overflow moisture persists | re-dry | `CAPACITY_EXCEEDED` | discounted | fee posted once | source-verified |
| Wet/dry mixing | store across >2 pt spread | `BIN_MOISTURE_SPREAD` refusal or mixing share | mixing spoilage + dockage | both lots | spread at settlement | segregate/isolate 500¢ | refusal data | lower price | once-only isolation | source-verified |
| Severe/repeated heating | repeated warm wet nights | silo heating loss bu | grade aging | whole bin | notices | aerate | `SILO_HEATING` | sample | heating ledger post | source-verified |
| Structural failure | let `grain_bin` inspection lapse + storm | failed flag | 1.25× spoilage (capped 2×) | resident lots | failed stamp | `repair_infrastructure_asset` | `get_infrastructure_status` | lower grade | repair cost post | source-verified |
| Dust explosion | high dust load, Night draw | condition loss, lot loss, liability | failed asset | structure + lots | failure stamp | `cleanStorageStructure` **dead** | `STORAGE_EXPLOSION` | smoke_damaged lots | loss + payable posts | source-verified |
| Pest spread | unbaited occupied bin | population grows | contamination at 40 | all residents | sticky stamp | bait 4,000¢ | `STORAGE_PEST_SPREAD` | `PEST_CONTAMINATED_LOT` refusal | bait post | source-verified |
| Co-storage contagion | wet lot beside clean lot | mate risk indexes | sample-grade uplift | co-residents | refreshed nightly | isolate 500¢ | risk readout | sample grade | isolation keyed | source-verified |
| Year boundary | carry wet/failed/pest lots | none reset | next-season cost | same lots | stamps persist | same recoveries | same notices | same refusal | same posts | source-verified |
| Bypass | caller grade/moisture label | ignored | none | none | none | none | `ignoredArgs` | persisted truth wins | no double post | source-verified |
| Recovery | aerate + dry + repair | moisture down, clock cleared | lower loss | bin healthy | cleared clock | real cost | status tools | higher grade | one post each | source-verified |
