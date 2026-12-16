# Stage 6 - Lifecycle timing: right, too early, too late

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | build, stock, night tick, `createFishHarvestWorkOrder`, harvest, sell, care | source-verified | pass |
| Reachable | Harvest requires an active work order (prompt note; handler gate) | source-verified | pass |
| Executed | Work order lifecycle runs through the scheduler | source-verified | pass |
| Effective | Early harvest yields reduced weight and grade; late harvest accrues mortality past the maturity day | source-verified | pass |
| Observable | `POND_HARVEST_READY` notice; maturity day recorded | source-verified | pass |
| Settled | Harvest mints an integer fish inventory lot | source-verified | pass |

**Verdict.** Partial: the chain and prerequisites are real at source; the weight/grade penalty magnitudes were not re-probed.
