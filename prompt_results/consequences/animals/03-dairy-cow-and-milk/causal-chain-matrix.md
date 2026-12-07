# Causal-chain matrix — dairy cow and milk

Columns fixed: `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Buy `dairy_cow` 6–40, milk on schedule, serviced cooler | sessions complete, SCC nominal, tank ≤4 C | yield on Wood curve | none | lactation/SCC persisted | crew wages, cooler upkeep | tank observation | premium grade | milk settlement (dairy-operations.ts:1151) | source-verified |
| Neglected | Skip milking sessions | missed ≤3, factor 1−0.15·missed (dairy-operations.ts:167) | SCC/mastitis rise, yield loss | milk commingles in tank | `missedMilkings`, `scc`, `mastitis` | resume cadence (no double recovery) | reserve/tank alerts | SCC discount | bounded loss | source-verified |
| Delayed | Fail cooler during warm spell | tank temp climbs (nextTankTempC:205) | spoilage share, dump threshold | whole commingled tank | `tankTempC` | service cooler (294) | tankDumpNotice (557) | refused/dumped | dumped loss posted (livestock-tick.ts:632) | source-verified |
| Severe/repeated | Mastitis left untreated, dirty tank | SCC uplift, clinical case | grade falls, withdrawal accrues | per-head → herd SCC | treatment records | treat_mastitis + withdrawal | SCC health task | lot discounted/refused | vet ledger | source-verified |
| Cross-entity | Introduce HPAI / positive-screen cow | milk hold stamped (livestock-reportable.ts:171) | whole lot held | common tank | `milkHoldUntilTick` | hold lapses; no caller clear | MILK_HOLD at outlet | product refused | no premium | source-verified |
| Year-boundary | Carry SCC/hold/lactation across rollover | next-year reads same fields | no silent reset | replacement inherits stamps (livestock-movements.ts:729) | absolute-tick clocks | continue treatment | next-year alerts | still refused if active | NAV discounted | source-verified |
| Recovery | Udder treatment, diagnostic, tank cleanup | grade restored once | history kept | none | records persist | bounded paid cost | alerts clear | partial price recovery | balanced ledger | source-verified |
| Bypass | Caller fat/protein/SCC label, alternate buyer, donation, forced sale | labels ignored/echoed (dairy-operations.ts:790) | none | stamps migrate | persisted | none | gate code | same gate everywhere | no upgrade minted | source-verified |
