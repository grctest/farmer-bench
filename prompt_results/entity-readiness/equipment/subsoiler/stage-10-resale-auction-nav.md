# Stage 10 — Resale, auction and NAV

**Stage question:** Is resale priced from real condition and hours, does auction apply the published fees/depreciation/noise/relist, and does NAV count the implement once?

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
| 7,500¢ relist | `engine/machinery.ts:1697` | source-verified | true |
| Sale removes asset, posts once | `tools/registry/machinery.ts:1445` | source-verified | true |
| NAV counts machine | `engine/scoring.ts:574` | source-verified | true |
| Lease return removes asset | `tools/registry/machinery.ts:1653`; lease night pass | source-verified | true |

## Trace

`get_machinery_status` -> `sell_machine`/auction -> quote/hammer -> `auctionSettlement` -> `applyEffects` -> `sellMachine` -> `scoreFarmRun`.

## Specifics and gaps

- Leased kit cannot be sold or auctioned; it is repossessed at expiry.
- No double-post found in source.
