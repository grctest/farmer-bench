# Stage 11 — Resale, auction and NAV

**Stage question:** Does `resaleValueAtCondition` price the roller from persisted condition/hours, does auction apply the 3% fee + 15000¢ transport, 4%/yr depreciation with 0.4 floor, ±10% noise and 7500¢ relist, and does every outlet consume the same condition truth with NAV counting the asset or proceeds but never both?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| Condition-priced resale | `engine/machinery.ts:488-505` | source-verified | true |
| 3% + 15,000¢ transport | `engine/machinery.ts:1689-1692`, `:1973` | source-verified | true |
| 4%/yr, 0.4 floor, ±10% noise | `engine/machinery.ts:1701-1705`, `:1822` | source-verified | true |
| 7,500¢ relist | `engine/machinery.ts:1697`; `machinery-auction.ts` | source-verified | true |
| Private sale and auction share the quote basis | `tools/registry/machinery.ts:1445`; `machinery-auction.ts` | source-verified | true |
| NAV counts machine resale | `engine/scoring.ts:574` | source-verified | true |
| Leased kit not sellable | `tools/registry/machinery.ts:1470-1478` | source-verified | true |

## Trace

`get_machinery_status` -> `sell_machine`/`list_machine_auction`/`settle_machine_auction`/`relist_machine_auction` -> quote/hammer -> `auctionSettlement` -> `applyEffects` -> `sellMachine` -> `scoreFarmRun`.

## Specifics and gaps

- No double-post across tick/year boundaries found in source.
