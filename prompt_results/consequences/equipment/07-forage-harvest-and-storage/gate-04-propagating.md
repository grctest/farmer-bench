# Gate 4 - Propagating

| Trace field | Evidence |
|---|---|
| Public tool/action | store a hot bale beside others; miss a cut window |
| Engine | `infrastructure-assets.ts#applyStorageCombustionNight`; `drying.ts#coStoredContagionUplift`; `forage.ts` herd feed path (`livestock-nutrition.ts#consumeStoredForage`); `forageCoverDays`. |
| Spread path | heating bale -> structure/lots -> herd ration -> purchased feed; missed cut -> herd shortfall. |
| Persistence | combustion history and lot quality persist. |
| Observation | combustion and feed-cover alerts. |
| Recovery | isolate/move, dispose, supplement. |
| Buyer/disposal gate | sale block. |
| Ledger/NAV | feed and disposal costs. |
| Exact source symbol | `infrastructure-assets.ts#applyStorageCombustionNight`; `livestock-nutrition.ts#consumeStoredForage` |
| Evidence class | source-verified |

**Verdict: PASS for combustion spread; the feed path is not gated (F-07-01).**
