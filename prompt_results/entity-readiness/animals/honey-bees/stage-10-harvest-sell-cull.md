# Stage 10 - When to harvest, sell and cull

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | harvest, grade, extraction, sale, sell hive, dispose colony | source-verified | pass |
| Reachable | `honeyTradeBlocked` shared hold at every spot/neighbour/contract honey outlet | source-verified | pass |
| Executed | `disposeColony`/`sellHiveColony` retire the colony id via the shared high-water mark; both refuse a colony reserved by an accepted contract | source-verified | pass |
| Effective | Queenless/mite-ridden/starved colonies stop being effective hives | source-verified (effectiveHives reads health) | partial |
| Observable | Buyer standing and channel gate | source-verified | pass |
| Settled | 25,000c hive value is an acquisition asset, not a repeated sale | source-verified | pass |

**Verdict.** Partial.
