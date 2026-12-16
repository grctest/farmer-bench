# Gate 4 - Propagating

| Trace field | Evidence |
|---|---|
| Public tool/action | failed barn, failed bin, outage with automation, fuel leak |
| Engine | `barnCapacityLossHead` (`FAILED_BARN_CAPACITY_LOSS_HEAD`); `failedStorageSpoilageFactor`; `power-system.ts#powerAvailable` -> automation pause list `automation-assets.ts#pausedAutomationAssetsForState`; `fuel-pricing.ts#fuelLotOutletGate`. |
| Spread path | shelter loss -> livestock; failed bin -> stored grain; outage -> milking/cooling/irrigation automation; fuel contamination -> machines and workers |
| Persistence | failure flags, outage days, contamination |
| Observation | alerts |
| Recovery | repair, refuel, generator |
| Buyer/disposal gate | stored product grade |
| Ledger/NAV | repair and lost product |
| Exact source symbol | `infrastructure-assets.ts#barnCapacityLossHead`; `power-system.ts#powerAvailable` |
| Evidence class | source-verified |

**Verdict: PASS.**
