# Stage 12 — Resale, auction and NAV

Verdict: **Not functional** for the cutter. Resale, auction and NAV machinery is live and condition-driven, but there is no cutter asset whose condition or proceeds can be counted.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail (entity) | `sell_machine`/auction tools generic; no cutter target |
| Reachable | Fail | No owned cutter to list |
| Executed | Fail | No cutter sale handler call |
| Effective | Fail | No condition-driven cutter price |
| Observable and recoverable | Fail | No cutter valuation in status |
| Settled and durable | Fail | No cash/inventory posting for the cutter |
| Repeatable and economical | Fail | No keep-vs-sell comparison possible |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Resale basis is live | `src/farmbench/engine/machinery.ts#resaleValueAtCondition:400` | Prices persisted condition/hours for owned machines | source-verified |
| Auction outcome is live | `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents:1560` | Published fees/depreciation/noise/relist for known machines | source-verified |
| NAV counts machines | `src/farmbench/engine/scoring.ts#computeNav:757`, `#computeDetailedNav:1484` | Machine/structure buckets; no cutter instance | source-verified |
| Ledger is single authority | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | Balanced posting; no cutter sale row | source-verified |
| Invariants guard unique ids | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | No cutter id to guard | source-verified |
| Design intent covers auctions | `lat.md/machinery-labor.md:39`, `lat.md/scoring.md:11` | Generic auction/NAV; no flower machine | committed-artifact |

## Full trace

1. **Public tool/action + schema.** `sell_machine`/auction tools exposed generically; no cutter id.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no flower predicate.
3. **Handler.** Sale handlers resolve owned catalog machines; cutter unresolved.
4. **Engine mutation.** `auctionRealisedGrossCents:1560` is never called for a cutter.
5. **Scheduler / Night caller.** No auction settlement for the cutter.
6. **Persisted state + invariants.** No asset or proceeds to double-count.
7. **Observation / alert.** `buildObservation:2280` publishes no cutter valuation.
8. **Ledger / NAV settlement.** `postLedgerEntry:141` and `computeNav:757` untouched.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCUT-09 (High) covers the downstream absence. Once the catalog row lands, verify that NAV counts either the asset or the proceeds, never both. See `findings-and-fixes.md`.
