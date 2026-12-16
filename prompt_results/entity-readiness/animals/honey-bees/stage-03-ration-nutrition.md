# Stage 3 - Ration and nutrition: good and bad

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_bees feed`, `water` actions | source-verified | pass |
| Reachable | `manageBeesFeed` / `manageBeesWater` in `registry-livestock-bees-actions.ts` | source-verified | pass |
| Executed | Feed path deducts persisted stores; winter storage settles at day 365 and nectar-season start (`settleApiaryWinterAndStorage`) | source-verified | pass |
| Effective | Winter feed target 15 kg; shortfall fraction costs health and population; starvation when feed ETA expires outside nectar season | source-verified | pass |
| Observable | `deriveWinterRisk`; `apiaryStorageQuality` | source-verified | pass |
| Settled | Ration kg per winter phase; honey moisture from ambient humidity | source-verified | pass |

**Verdict.** Partial: the starvation chain is modelled at source (including mowed-strip forage dearth via `FORAGE_DEARTH_GRACE_TICKS`), but a mowed strip's effect on colony death was not executed.
