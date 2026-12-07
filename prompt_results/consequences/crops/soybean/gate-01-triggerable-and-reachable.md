# Gate 1 — Triggerable and reachable (`soybean`)

Gate verdict: **Pass / Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | `plant_field`, harvest, spray, store, sell |
| Registration / availability | Stand/occupied gates `registry-work-order-planting.ts:757-796` |
| Handler | `applyPlantCompletion` (`crop-completion.ts:760`); `applyHarvestCompletion` (`crop-completion-harvest.ts:357`) |
| Engine mutation | Stand creation (`crop-completion.ts:1102-1239`); lot + stand clear (`crop-completion-harvest.ts:150-241`) |
| Scheduler/Night caller | Agronomy tick; storage Night pass (`market-system.ts:415`) |
| Persisted state / invariants | `cropStand`, `fieldHistory`, soil N pool, lots |
| Observation / alert | Field/pollination/weather alerts (partial) |
| Recovery action | Replant (`registry-work-order-planting.ts:771-795`) |
| Buyer / disposal gate | `settledLotPriceCents` → ticket |
| Ledger / NAV settlement | `computeNav` |
| Source symbol | `soybean.json`; `CALIBRATED_PLANTING_WINDOWS.soybean` (`timing-curves.ts:360-368`) |
| Evidence class | source-verified |

## Assessment

Every named soybean omission is reachable: outside-window planting is committable with a warning
(`work-order-planning.ts:265-287`), flowering insecticide is an ordinary spray, and never-harvesting
is the absence of a harvest order while the stand persists (`crop-completion.ts:1773-1852`).
