# Stage 10 — Resale, auction and NAV

Verdict: **Partially functional.** Resale/auction math is engine-derived and single-posted with correct commission/transport/depreciation/noise/relist; the `leased` guard on both sale outlets is dead because the flag is never persisted.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| `resaleValueAtCondition` from stable full-condition basis × condition, haircut/hours/age | `machinery.ts#resaleValueAtCondition:266`, `#fullConditionValueCents:256`, `#realisticResaleValueCents:305`, `#USED_MACHINE_SALE_HAIRCUT_PCT:1143` | source-verified |
| Auction: 3% commission + 15,000¢ transport, 4%/yr age with 0.4 floor, ±10% noise, 7,500¢ relist | `machinery.ts#AUCTION_COMMISSION_RATE:1107`, `#AUCTION_TRANSPORT_CENTS:1109`, `#AUCTION_MARKET_NOISE_PCT:1112`, `#AUCTION_RELIST_COST_CENTS:1115`, `#AUCTION_AGE_DEPRECIATION_PER_YEAR:1121`, `#AUCTION_MIN_AGE_FACTOR:1123`, `#auctionRealisedGrossCents:1195`, `#auctionSettlement:1300` | source-verified |
| Auction book is engine-derived `fullConditionValueCents`, not caller-supplied | `tools/registry/machinery-auction.ts#settle_machine_auction:179-198` | source-verified |
| Reserve failure → `not_sold`, no cash/removal; re-settle blocked; relist fee posted | `machinery-auction.ts:199-221, 131-147, 321-422` | source-verified |
| `sell_machine` posts cash/equipment/gain/loss once and removes asset | `tools/registry/machinery.ts#sell_machine:511-631`; `equipment-acquisition.ts#sellMachine:47` | source-verified |
| NAV counts machine resale + receivables | `scoring.ts#computeNav:461-488` | source-verified |
| `machine.leased === true` never set; lease sale/auction guards dead | `tools/registry/machinery.ts:820-836`; `state/land-state.ts:38`; `machinery-auction.ts:44-50`; `machinery.ts:511-631` | source-verified (SUB-06) |

## Full trace

- **Public tool/action + schema.** `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` (`tools/registry/machinery.ts:511,634`; `machinery-auction.ts:29,115,321`); schemas admit `machineId`, `listingId`, `reservePriceCents`.
- **Registration/availability predicate.** `auctionToolEntries` spread once; phase M/A/E; no duplicate; no sale-domain prerequisite.
- **Handler.** `sell_machine` quotes `machineSaleQuoteCents`, nets `auctionSettlement`, computes book/gain/loss, posts one balanced set, removes asset. Auction list/settle/relist enforce open/relisted/not_sold/sold state, lien release, in-use guard, duplicate listing guard.
- **Engine mutation.** `auctionRealisedGrossCents` uses seeded `machinery.auction` stream and state-derived book/condition/hours; `auctionSettlement`; `sellMachine` filter; auction listing status changes.
- **Scheduler/Night caller.** No night auction system; settlement is synchronous tool-driven (phase M/A/E). Score/scoring fold reads final state.
- **Persisted state + invariants.** `state.machineAuctions` listing records, `MachineState.resaleValueCents/fullConditionValueCents`, ledger accounts; invariants bound resale/purchase and verify ledger/cash equality.
- **Observation/alert.** `buildObservation` publishes `assetSales.machines` with quote/book/`enablingTool: 'sell_machine'` (`observe-views.ts:846-855`) and auction listings with `settle_machine_auction` (`:514-549`).
- **Ledger/NAV settlement.** Cash debit on sale, equipment credit at book, gain/loss accounts; NAV machinery bucket + receivables; relist posts `repairs`/cash.

## Gates (7)

| Gate | Status | Note |
|---|---|---|
| Exposed | Pass | All four sale tools present once. |
| Reachable | Pass | Cash/lien/in-use gates clear for owned subsoiler. |
| Executed | Pass | Single settlement mutation. |
| Effective | Pass | Engine-derived gross; no caller price mint. |
| Observable+recoverable | Pass | Quotes/book/enabling tools published. |
| Settled+durable | Pass | No double post across tick/year; status blocks replay. |
| Repeatable+economical | Partial | Leased kit guard dead (SUB-06); one seed cannot prove profitability. |

## Findings

SUB-06 (High). See `findings-and-fixes.md`.
