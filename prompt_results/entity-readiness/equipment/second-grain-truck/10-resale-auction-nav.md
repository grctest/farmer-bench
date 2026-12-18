# Stage 10: Resale, auction and NAV value

**Stage verdict: Partially functional.** Evidence class: **source-verified** for engine/tool wiring; **source-derived arithmetic** for the used-NAV gap. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` single entries. |
| Reachable | PASS | Lien release, lease and in-use gates disclose `release_lien`/`cancel_work_order`. |
| Executed | PASS | Handlers call the shared valuation/settlement authorities. |
| Effective | PARTIAL | Sale posts cash/receivable/NAV once on the right ID, but the used-unit NAV basis is set far below cash at acquisition (TR2-USED-NAV). |
| Observable and recoverable | PASS | Status publishes `catalogResaleAnchorCents`, `saleQuoteCents`, `bookValueCents`, `fullConditionValueCents`, `resaleValueCents`. |
| Settled and durable | PASS | Machine filtered by exact id; auction listings closed; invariants bound money. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Complete trace

- **Public tool/action and schema.** `sell_machine` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, 1460–1612), `list_machine_auction`/`settle_machine_auction`/`relist_machine_auction` (`src/farmbench/tools/registry/machinery-auction.ts`, 31, 132, 390).
- **Registration/availability.** Single admitted entries; `MACHINE_IN_USE`, `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE` codes with enabling tools.
- **Handler.** `sell_machine.invoke` (machinery.ts tools 1460–1612) resolves machine (1476), rejects leased (1481), lien-blocked (1496), in-use (1507), prices from `realisticResaleValueCents`/`machineSaleQuoteCents`, posts ledger and calls `sellMachine(posted, machineId, proceeds, {cashAlreadyPosted:true})`; closes open auction listings (`machinery-auction.ts#closeMachineAuctionListings`, 522–540). Auction `settle_machine_auction` (machinery-auction.ts 132–365) checks reserve, lien (`lienSaleGuard`, 192–204), computes `auctionSettlement(realised.grossCents)` (293), posts `Auction sale` ledger (344) and removes the machine; failed reserve posts a flat 7,500¢ fee once (236–284) and relist is free (390–510).
- **Engine mutation.** `src/farmbench/engine/machinery.ts#resaleValueAtCondition` (506–518), `#realisticResaleValueCents` (580–595, haircut `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` line 1897), `#machineSaleQuoteCents` (1905–1910), `#machineBookValueCents` (1918+), `#auctionRealisedGrossCents` (1954–2010) = book × condition × hours (1/(1+h/4000)) × age (4%/yr, floor 0.4) × ±10% seeded noise (`machinery.auction` stream), `#auctionSettlement` (2106–2125) = gross − 3% commission − 15,000¢ transport, `#auctionHammerWithReserve` (2033–2050).
- **Scheduler/Night caller.** Auction settlement is handler-driven; no Night caller required.
- **Persisted state/invariants.** Machine removed by exact `machineId` (`sellMachine`, equipment-acquisition.ts 78–99) so the first truck's record is untouched; `machineAuctions[]` listing state; invariants bound machine money (invariants.ts 1568–1574).
- **Observation/alert.** Status shows valuation anchors (809–821); `get_contractor_market`/status show seller-conflict flag (671–672).
- **Ledger/NAV settlement.** One sale posting; receivables where applicable; NAV machinery bucket sums `resaleValueCents` over remaining machines (`src/farmbench/engine/scoring.ts`, 780–784).
- **Exact source symbols.** `src/farmbench/tools/registry/machinery.ts#sell_machine`; `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`, `#closeMachineAuctionListings`; `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#machineSaleQuoteCents`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `#AUCTION_COMMISSION_RATE` (1820), `#AUCTION_TRANSPORT_CENTS` (1823), `#AUCTION_RELIST_COST_CENTS` (1829), `#AUCTION_AGE_DEPRECIATION_PER_YEAR` (1835), `#AUCTION_MIN_AGE_FACTOR` (1837), `#USED_MACHINE_SALE_HAIRCUT_PCT` (1897).

## Entity-specific checks

- Selling/auctioning the second truck filters only its `machineId`; the first truck's asset record and NAV are unchanged.
- Auction nets 3% commission + 15,000¢ transport (`auctionSettlement` 2118–2124); age depreciates 4%/yr to floor 0.4 (1988–1991); ±10% noise from the seeded `machinery.auction` stream (1992–2000); relist costs 7,500¢ once (machinery-auction.ts 236–284); lien release is enforced by `lienSaleGuard` (192–204).
- **TR2-USED-NAV (Medium)** rests here: the acquisition handler stamps `fullConditionValueCents = purchase_price_cents` (4,500,000¢) for a used unit, then `realisticResaleValueCents` stacks condition 0.58 × wear 0.6 × age 0.9 × haircut 0.75 → 978,750¢ NAV at a 2,362,500¢ cash price. The sale/auction math is correct *given* that basis; the defect is the acquisition stamp.

## Findings

- **TR2-USED-NAV (Medium)** — used-unit NAV minted at ≈41% of cash paid.

Back to the [pack index](README.md).
