# Causal-chain matrix - unsellable output disposal and liability

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | none | sound lots, no duties | n/a | n/a | snapshot verified | n/a | normal | parity | invariants | source-verified |
| Condemned carcass | diseased/dead animal | dead rows; disease stamp | dead-stock deadline | herd -> waste -> water/soil | rows persist | render/compost/bury paid | dead-stock alert | all sale outlets refuse | duty once | source-verified (lat) |
| Contaminated lot | hold/unsound grade | lot hold stamp | expiry | donation/neighbour/insurance/collateral | hold persists | lawful disposal | refusal + enabling tool | refused at every outlet | disposal cost | source-verified |
| Residue/withdrawal | treat then bottle/sell early | hold tick | withdrawal countdown | milk/honey lot | persists | wait or dispose | withdrawal alert | refused | no cash | source-verified |
| Dead stock left | skip disposal | deadline clock | notice fine; predation/disease rise | water/soil/neighbour | markers persist | dispose | notice | n/a | duty once | committed-artifact |
| Reportable spill | ignore containment | per-year capped liability stamp | no further accrual (F-08-01) | soil/water/neighbour | stamp persists | contain_spill | spill + complaint notices | n/a | remainder unposted | source-verified |
| Notice to comply | ignore regulator notice | 14-day clock | daily fine once per due day | standing/regulator | marker per day | comply | notice | n/a | fine incremental | source-verified |
| Salvage/feed diversion | route rejected output | same shared gate | n/a | feed/slaughter/salvage | lot persists | lawful disposal | refusal | refused or documented fallback | no cash mint | source-verified |
| Insurance claim | claim uncovered/underinsured/late | notice/document checks | coinsurance haircut | policy | claim keys persist | appeal | claim status | capped payout | key once | committed-artifact |
| Duplicate disposal | retry render/remove/claim | once-key hit | no second charge | n/a | key persists | n/a | n/a | no double removal | idempotent | source-verified |
| Year-boundary | roll held lot/carcass into new year | state persists | deadline/fine continues | next year | persisted | dispose | same alert | same refusal | no silent clear | source-verified |
| Cash-poor fine | duty posts with no cash | cash goes negative | overdraft distress | credit/NAV | ledger persists | repay/credit | finance alert | n/a | no payable row (F-08-02) | source-verified |
