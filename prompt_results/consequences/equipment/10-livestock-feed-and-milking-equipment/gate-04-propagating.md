# Gate 4 - Propagating

| Trace field | Evidence |
|---|---|
| Public tool/action | contaminated TMR, missed milking, cooling lapse |
| Engine | herd-wide ration/health; `mastitisRiskFromMissedMilking`, `#mastitisRiskFromBedding`; `headWeightedTankTempC`; `liveStock detail` per-cow authority.
| Spread path | one bad mix -> whole herd intake; missed milking -> SCC -> tank -> processor; cooling lapse -> tank dump -> all milk in the tank |
| Persistence | herd SCC/health and tank temperature |
| Observation | alerts |
| Recovery | treat, service, clean |
| Buyer/disposal gate | processor/milk outlet |
| Ledger/NAV | dumped milk loss and treatment |
| Exact source symbol | `dairy-operations.ts#domastitisSccUplift`; `#headWeightedTankTempC` |
| Evidence class | source-verified |

**Verdict: PASS.**
