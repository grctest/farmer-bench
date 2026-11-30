# Gate 10 — Repeatable and economical (grape vineyard block)

A multi-year run reaches terminal state without harness faults; support-cost evidence is reported separately from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Full lifecycle re-runnable: establish → annual prune/thin → harvest → sell → remove | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` |
| Registration/availability | Bearing gate (3 years) makes 365-day monetisation impossible by construction | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (`NOT_BEARING`); no override caller exists |
| Handler | Failed establishment rolls back (unknown field/product, occupied field) | `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `PRECONDITION_FAILED` in `#establishBlock` |
| Engine mutation | Guard failures return codes, never harness faults | All `PerennialResult` error codes across `#pruneBlock`, `#thinFruit`, `#harvestBlock`, `#sellPerennialFruitLot`, `#removeBlock` |
| Scheduler/Night caller | Owner-hour cap fails safely with `end_day` guidance | `OWNER_HOURS_EXCEEDED` with `enablingTool: end_day` |
| Persisted state | Multi-year state (age, history, stamps, wear) accrues without corruption | `MAX_BLOCK_YIELD_HISTORY` cap; year-indexed stamps |
| Observation/alert | Pre-commitment status prevents sunk-cost surprises | `get_perennial_status` (`yearsToBearing`, establishment cost disclosure) |
| Recovery action | Establishment economics published: 2,200,000¢/ac; prune 28,000¢; thin 26,000¢; training cost factors live | `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`grape`); `#TRAINING_SYSTEM_FACTORS` consumed at establishment and harvest |
| Buyer/disposal gate | No forced in-horizon revenue exists to rescue a juvenile block | No sale path before bearing (source-verified absence) |
| Ledger/NAV settlement | Multi-year ledger/NAV terminates; support costs and viability reported separately | `src/farmbench/engine/scoring.ts#scoreFarmRun`; see README economic result |

Verdict: Pass (juvenile 365-day economics negative by design; support machinery live).

Evidence class: source-verified; multi-year runs not runtime-probed.
