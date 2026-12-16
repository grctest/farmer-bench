# Causal-chain matrix — barley

Identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365 days (730 Fusarium/rotation), `realism_v1` for zone/weather seams, runtime **not re-probed**. `barley`: 1100 GDD at 4/28 C, plant Mar 20–Apr 25 (opt Mar 25–Apr 10), harvest Jul 5–Aug 10, 95 bu/ac at 450¢/bu, 90 lb/ac seed, 0.85 stand, N ref 80, flags `stubble_crop,storage_sensitive,straw_yielding`, 48 lb/bu, safe 12–13%, severe 15%, malting band 9–12.5%.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline: optimum plant, split N, clean rotation, timely fungicide, harvest at moisture, dry, sell malting | None | Healthy stand | Protein in band; malting premium | Rotation memory | Stand cleared | Normal inputs | Window + field status | Malting price with straw byproduct | One post; NAV reconciles | source-verified |
| Neglected: skip heading fungicide after a cereal | Omitted spray | DON risk rises | Sample grade, germination loss | Rotation small-grain group | DON persists on lot | Paid spray, partial | Fusarium alert | Refused/downgraded at all outlets | Single post | source-verified |
| Delayed: plant late, heading into heat | Late plant | Late slope loss | Protein overshoot, lower yield | Shared seed/crew | Stand persists | Replant option | Window warning | Feed grade only | Seed debited once | source-verified |
| Severe/repeated: apply excess N | Over-fertilise | Protein above 12.5% | Malting premium lost everywhere | None | Lot grade persists | None (irreversible grade) | Protein readout | Feed price | No premium mint | source-verified |
| Cross-entity: wet barley into warm bin | No aeration | Wet clock | Heating, shrink, DON, germination drop; mates damaged | `binMixingSpoilageShare` | Lot condition persists | Dry/aerate/isolate | Bin heat readout | Feed refusal | Shrink/fee once | source-verified |
| Year-boundary: never harvest | No harvest order | Mature stand remains | Shatter/lodging/moisture decay; blocks replant | Successor blocked | Survives day 365; **no unharvested marker** | Harvest only | Field status | No lot, no cash | No mint | source-verified (F1) |
| Attempted recovery: re-dry, regrade to feed, sell | Paid actions | Lower moisture; feed grade | Bounded recovery, no malting premium | Same lot | Residual grade | Fuel + fee once | Dryer status | Feed price only | Once-key | source-verified |
| Attempted bypass: relabel feed/DON lot as malting | Caller label | Truth unchanged | None | Every outlet | Persisted grade | Paid disposal | Refusal code | Refused; never malting price | No posting | source-verified |
