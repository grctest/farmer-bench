# Causal-chain matrix — sorghum

Columns are fixed by the prompt. Every material cell is source-verified unless marked otherwise.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Optimum-window plant, timely harvest | Stand established | Normal GDD fill | n/a | Field history recorded | n/a | Standard status | 450¢/bu reference | Ticket posts once | source-verified catalog/price |
| N1 late/frost | Plant near Jul 5, frost before maturity | Frost stand failure (`plantingFrostStandFails`) | Lost GDD, immature stand | Replant debt | Failed stand persists | Paid replant | Frost alert (not verified) | No saleable lot | Replant cash debit | source-verified call site; not re-probed |
| N2 never harvest | Omit harvest | Standing stand remains | Shatter/lodging/frost | Bin/buyer none | Stand carries into next year | Late harvest | Horizon marker | No phantom lot | No cash posted | partially verified |
| N3 wet harvest + warm bin | Harvest wet, bin warm | Lot moisture high | Shrink + mycotoxin risk (`mycotoxinRiskIndex`) | Bin mixing share | Lot grade decays | Drying/aeration | Wet-bin notice | Sample grade / lower price | Dock lines in ticket | source-verified helpers |
| N4 drought 0.65 | Withhold water at boot | Water-quality history drops | Yield factor `1-0.65*(1-r)` | Following crop soil | Stress state persists | Irrigation (if any) | `etDeficitFactor` telemetry | Lower quantity | Yield applied once | source-verified |
| N5 weeds/tillage | Repeated wet tillage, no weed control | Compaction/seedbank rise | Lower yield | Neighbour seedbank | Survives rollover | Mechanical control | Not verified | Lower grade | n/a | partially verified |
| N6 year boundary | Carry damage/debt | n/a | Next-season yield and cash | Rotation | Persisted | n/a | n/a | n/a | Invariants | not re-probed |
| N7 relabel / price as corn | Relabel wet/frost lot | Caller label ignored | n/a | n/a | Lot truth persists | n/a | n/a | Same refusal, 450¢/bu | No cash mint | source-verified `settledLotPriceCents` |
| P1 hot dry site | Optimum plant on hot dry site | Drought stress | Sorghum loses less than corn at same ET deficit | n/a | n/a | n/a | Telemetry | Better relative outcome | n/a | source-derived from 0.65 vs 1.3 |
| P2 timely recovery | Replant/spray/dry | Bounded | Residual damage | n/a | n/a | Real cost | n/a | Improved grade | Cash debit once | partially verified |
| P3 timely harvest + aerated storage | Clean storage | Low moisture | Grade preserved | n/a | n/a | Drying cost | n/a | Full price | Ticket posts | partially verified |
