# Causal-chain matrix - weather compounding and seasonal legacy

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | none | seeded day weather | n/a | n/a | snapshot verified | n/a | normal | parity | invariants | source-verified |
| Heat then flood | compound campaign steps | heat stress; soil drying | flood on weakened field; larger loss | field -> stand -> grade | soil water persists | drain/irrigate | event stages + alerts | lower grade | bounded loss | committed-artifact |
| Drought then frost | water-stressed stand + frost night | water stress | frost kill / GDD loss | field | stand quality persists | frost protection | frost alert | failed stand | capped protection | committed-artifact |
| Hail swath + wind + replant | campaign | lodging, swath damage | replant window closes | neighbouring fields differ | field history | replant work order | hail alert | lower yield | sunk cost | committed-artifact |
| Livestock heat/cold | push THI/windchill | intake and water-freeze change | health decline | herd -> sale gate | condition persists | bedding/water/ventilation | heat/cold alert | cull at lower value | paid recovery | committed-artifact |
| Tile blowout / winter burst | ignore winterisation | blowout/ burst stamp | repair record + cost | field water -> yield | repair record persists | `repair_tile`/`repair_burst_pipe` | BURST_PIPE/TILE_BLOWOUT | n/a | cost once | source-verified |
| Pest carry-over | weather-driven pressure | inoculum rises | next-year rotation pressure | later crop | pressure persists | rotation/control | pest alert | yield loss | bounded | committed-artifact |
| Perennial loss | winter injury on block | frost injury pct | block factor drag next years | fruit lots/NAV | yield history persists | prune/remove | block alert | lower grade/value | paid care | source-verified |
| Forecast misuse | treat forecast as fact | no state change | n/a | n/a | n/a | n/a | advisory band label | n/a | no mutation | source-verified |
| Compaction advisory | raise deep compaction | carryover alert | advisory projection only | NAV reads persisted value | persists | deep till | two distinct ids | n/a | projection excluded | source-verified |
| Hazard band bypass | default run arms extreme off-band (F-10-01) | event active | magnitude settles | whole farm | event record | response | event alert | loss priced outside band | no reset | source-verified |
| Year-boundary | carry soil/pest/perennial legacy into 730 days | persists | next-season value reflects damage | all | absolute/stamped | paid care | same alerts | lower value | no silent clear | source-verified |
