# Stage 7 — Cooling and florist contracts

**Verdict: fully functional.** Direct florist channels and the florist specialty programme gate on standing, capacity, grade and identity, reject caller prices, and settle once.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `sell_direct`, `sign_specialty_contract`, `file_specialty_document`, `settle_specialty_contract`, `get_market_standing`; `settleDueCollections` is a Night/evening engine sweep | source-verified |
| Reachable | pass | flower lot, standing, contract terms, documents | source-verified |
| Executed | pass | `marketChannelsToolEntries` (`market-channels.ts:466`), `specialtyMarketToolEntries` (`markets-specialty.ts`), `isFloristProgramme` (`specialty-contracts.ts:567`), `settleDueCollections` (`marketing-contracts.ts:323`) | source-verified |
| Effective | pass | `florist_direct` 18% premium scaled by standing, 2,400/day; specialty florist programme accepts bunches; `buyerStandingBlock` before pricing (AUD-03 resolved); caller price/grade ignored | source-verified |
| Observable | pass | demand headroom, standing, contract status, delivery windows |
| Settled/durable | pass | cash or receivable posted once; inventory consumed once; collections settle in the evening phase with once-only notices | source-verified |

## Trace

- Engine: `settledLotPriceCents` (`market-sale-paths.ts`), `buyerStandingBlock` (`buyer-standing.ts`), `isFloristProgramme` (`specialty-contracts.ts:567`), `settleDueCollections` (`marketing-contracts.ts:323`), `floristDemandCapBunches` (`flower-enterprise.ts:430`), `flowerDemandHeadroom` (447).
- Tools: `marketChannelsToolEntries`, `specialtyMarketToolEntries`.
- Persisted state: standing, contract documents, scheduled collections, inventory.
- Ledger/NAV: cash/receivable, inventory.
- Symbols: `FLORIST_PROGRAMME_ID`, `FLOWER_GRADES`.

## Notes

The florist programme path explicitly handles flower lots and bunch units; the shared sale gate still flags ornamental lots so a flower programme cannot be forced through a grain default.
