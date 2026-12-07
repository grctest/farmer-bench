# Stage 10 — Resale, auction and NAV

**Stage question:** Is resale priced from real condition and hours against the 600,000¢ anchor, does auction apply 3% + 15,000¢ transport plus depreciation/noise/relist, and does NAV count the asset once?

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
| Resale = full-condition basis x condition | `engine/machinery.ts:488-505` (`resaleValueAtCondition`) | source-verified | true |
| Auction 3% commission + 15,000¢ transport | `engine/machinery.ts:1689-1692`, `:1973` (`auctionSettlement`) | source-verified | true |
| 4%/yr depreciation, 0.4 floor, ±10% noise | `engine/machinery.ts:1701-1705`, `:1822` (`auctionRealisedGrossCents`) | source-verified | true |
| 7,500¢ relist | `engine/machinery.ts:1697`; `tools/registry/machinery-auction.ts` | source-verified | true |
| Sale removes asset and posts cash once | `tools/registry/machinery.ts:1445` (`sell_machine`) | source-verified | true |
| NAV counts machine resale | `engine/scoring.ts:574` | source-verified | true |
| Leased kit cannot be sold | `tools/registry/machinery.ts:1470-1478` | source-verified | true |

## Trace

`get_machinery_status` shows condition -> `sell_machine` or `list_machine_auction` -> `machineSaleQuoteCents`/`auctionHammerWithReserve` -> `auctionSettlement` -> `applyEffects` posts cash/equipment/gain -> `sellMachine` removes the asset -> `scoreFarmRun` machinery bucket no longer counts it.

## Specifics and gaps

- The opening fleet unit has no purchase cost, so `machineBookValueCents` derives a basis from the full-condition value rather than a zero ledger balance.
- No double-post across a tick boundary was found: sale removes the machine in the same reducer that posts cash.
