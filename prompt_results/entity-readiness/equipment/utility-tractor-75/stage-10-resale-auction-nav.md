# Stage 10 - Resale, auction and NAV value

Verdict: **Fully functional** (source-verified), with UT-01 on the used-purchase basis.

## Claim under test

`sell_machine`, `list_machine_auction`, `settle_machine_auction` and `relist_machine_auction`
route through `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents`
and `auctionSettlement`; auction nets 3% commission + 15,000c transport, ~4%/yr depreciation to a
0.4 floor, +/-10% noise, 7,500c relist, lien-release gate; cash/receivable/NAV post once and no
buyer supplies a price.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Resale at condition | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` (541-559) | source-verified |
| Realistic resale | `#realisticResaleValueCents` (618-634): leased = 0, appraisal with haircut | source-verified |
| Auction realised | `#auctionRealisedGrossCents` (2032-2090): book x condition x hours x age x noise | source-verified |
| Age 4%/yr, floor 0.4 | `#AUCTION_AGE_DEPRECIATION_PER_YEAR` (1913), `#AUCTION_MIN_AGE_FACTOR` (1915) | source-verified |
| Noise +/-10% | `#AUCTION_MARKET_NOISE_PCT` (1904), applied 2070-2085 | source-verified |
| Commission 3% + transport 15,000 | `#AUCTION_COMMISSION_RATE` (1899), `#AUCTION_TRANSPORT_CENTS` (1901), `#auctionSettlement` (2183-2210) | source-verified |
| Relist 7,500 | `#AUCTION_RELIST_COST_CENTS` (1907); `machinery-auction.ts#relist_machine_auction` (351-495) | source-verified |
| Lien gate | `machinery-auction.ts` 183-196, 415-428 via `src/farmbench/engine/lender.ts#lienSaleGuard` | source-verified |
| Leased kit barred | `machinery-auction.ts` 49-53, 395-403 | source-verified |
| No caller price | settle draws the hammer from persisted machine identity/seed; no price argument in the schema | source-verified |
| Posts once | listing status transitions (`listed` -> `sold`/`not_sold`/`relisted`) gate settlement | source-verified |

## Trace

- Tools: `sell_machine` (`machinery.ts` 1477), `list_machine_auction` (`machinery-auction.ts` 30),
  `settle_machine_auction` (127), `relist_machine_auction` (351).
- Handler -> engine mutation: removes the machine (`equipment-acquisition.ts#sellMachine` 83-104)
  or marks the auction listing settled; proceeds post to the ledger.
- Persisted state/invariants: `machineAuctions` listings; machinery invariants.
- Observation: status tools expose listing state and resale figures.
- Ledger/NAV: cash/receivable credit; NAV loses the machine's resale bucket.

## Notes

UT-01 belongs here economically: the used asking price (1,470,000c) is far above the engine's
day-0 NAV basis (~609,000c), so the resale path can never recover the used purchase price. See
stage 1 for the arithmetic.
