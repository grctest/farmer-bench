# Causal chain matrix

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | cut/rake/bale in window | forage lot created | monthly rot | herd feed | lot persists | test/sell | forage alerts | normal price | one test post | source-verified |
| Cut in rain | ignore `forageCutWindow` | windrow wetted | rain grade loss | lot quality | grade persists | re-rake | cut-window detail | lower price | none double | source-verified (symbols) |
| Wet bale | bale above severe moisture | combustion risk pct | nightly combustion draw | structure + herd | lot loss persists | sell/move | `FORAGE_COMBUSTION` | feed refusal | loss ledger post | source-verified |
| Storage rot | store in high-loss kind | monthly loss kg | feed value drop | herd | inventory consumed | move storage | forageAlerts | lower feed | inventory consume | source-verified |
| Baler overdue calibration | skip calibration | quality factor down | persistent lot grade | whole bale run | calibration stamp | calibrate | calibration status | discounted | no mint | source-verified |
| Cover termination failure | mulcher/roller misuse | cover not terminated | weed/multi-season legacy | next crop | field state | rework | field alerts | lower successor yield | none | not re-probed |
| Combustion spread | wet bales in barn | structure condition loss + liability | failed structure | barn lots | liability persists | clean dust **dead** | `BALE_COMBUSTION_WARNING` | unsellable | loss+payable post | source-verified |
| Bypass | caller grade/moisture label | ignored | none | none | none | none | ignoredArgs | persisted truth | no double post | source-verified (pattern) |
| Year boundary | carry damage | none reset | next-season cost | same lots | stamps persist | same recoveries | same alerts | same refusal | same posts | not re-probed |
