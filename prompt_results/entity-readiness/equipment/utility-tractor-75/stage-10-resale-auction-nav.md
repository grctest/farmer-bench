# Stage 10 — Resale, auction and NAV value

## Stage question

Do `sell_machine`, `list_machine_auction`, `settle_machine_auction` and `relist_machine_auction` price from engine-derived resale functions, net 3% commission + 15,000¢ transport, depreciate ~4%/yr to a 0.4 floor with ±10% noise, charge 7,500¢ to relist, honour the lien gate, and post cash/receivable/NAV once with no buyer-supplied price?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Four tools registered once |
| Reachable | Pass | source-verified | Machine must be owned, not leased, not bound, no open listing |
| Executed | Pass | source-verified | Handlers compute gross, reserve, fees, ledger |
| Effective | Partial | source-verified | Auction math is caller-proof; NAV basis at mint overstates the sale quote |
| Observable & recoverable | Pass | source-verified | Returns gross/commission/transport/net/book/gain/loss; `not_sold` + relist |
| Settled & durable | Pass | source-verified | Ledger posts once; listing status persisted in `machineAuctions` |
| Repeatable & economical | Partial | source-verified | Fees and noise are real; economic outcome not established |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Resale at condition | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` (`:488-500`) | source-verified | Full-condition basis × condition |
| Realistic resale | `machinery.ts#realisticResaleValueCents` (`:565-580`) | source-verified | Hours/age appraisal + 0.75 haircut; leased = 0 |
| Auction gross | `machinery.ts#auctionRealisedGrossCents` (`:1822-1878`) | source-verified | book × condition × hours × age × (1+noise) |
| 3% commission + 15,000¢ transport | `machinery.ts#AUCTION_COMMISSION_RATE` (`:1689`), `#AUCTION_TRANSPORT_CENTS` (`:1691`), `#auctionSettlement` (`:1973-1992`) | source-verified | Confirmed |
| 4%/yr depreciation, floor 0.4 | `machinery.ts:1703-1705, 1855-1859` | source-verified | Confirmed |
| ±10% noise | `machinery.ts:1694, 1860-1868` | source-verified | Registered RNG stream `machinery.auction` |
| 7,500¢ relist | `machinery.ts:1697`; `src/farmbench/tools/registry/machinery-auction.ts:356` | source-verified | Flat fee on a failed reserve |
| Lien gate | `src/farmbench/tools/registry/machinery.ts:1471-1485` | source-verified | `SALE_REQUIRES_LIEN_RELEASE`, `enablingTool: release_lien` |
| No caller price | `machinery-auction.ts:29-140`; `machinery.ts:1451-1455` | source-verified | Only reserve is caller-supplied; gross is engine-derived |
| Direct sale net | `machinery.ts:1493-1555` | source-verified | `machineSaleQuoteCents` then `auctionSettlement` |
| New-machine NAV stamp | `machinery.ts:1147-1181`; `src/farmbench/engine/scoring.ts:574-577` | source-verified | `resaleValueCents: costCents` for new units |
| NAV/sale quote share basis (doc claim) | `machinery.ts:556-564` | source-verified | Comment claims shared basis; buy handler does not apply it for new units |

## Full trace

- Public tools: `sell_machine` (`:1445`), `list_machine_auction` (`machinery-auction.ts:29`), `settle_machine_auction` (`:123`), `relist_machine_auction` (`:356`).
- Schema / registration: M/A/E; reserve/listingId args only.
- Handler: ownership/lease/bound/lien checks; quote; reserve decision; fees; ledger entries; listing status.
- Engine mutation: machine removed on sale; listing status; `machineAuctions` array.
- Scheduler / Night: no Night caller; settlement is agent-driven.
- Observation: `get_machinery_status` exposes `resaleValueCents`, `bookValueCents`, `saleQuoteCents`, `conditionAtResaleCents`, `estimatedAgeYears`.
- Ledger / NAV: cash debit, equipment credit, gain/loss account; NAV drops when the asset is removed.
- Invariants: `machineAuctions` bounded by `FOUNDATION_BOUNDS.maxMachineAuctions`.

## Source-verified specifics and gaps

- **UT-03 (Medium):** a new machine is booked at purchase cost while `machineSaleQuoteCents` already applies the 0.75 haircut and hours factor. The persisted NAV therefore exceeds the liquidation quote from day 0; the first condition write (`withRecomputedResale`) steps NAV down. No money is minted, but NAV is momentarily overstated relative to the documented shared basis.
- A used machine's full-condition basis is the **new** catalog price (`machinery.ts:1147-1149`), so its realistic resale after the 2,000-hour haircut is well below the used price paid. This is a deliberate appraisal model but a material economic datum for the persona.
- Direct `sell_machine` and auction both net the same 3% + transport; the direct path is not fee-free.
- No runtime probe was performed.
