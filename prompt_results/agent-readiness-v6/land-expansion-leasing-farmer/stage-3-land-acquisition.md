# Stage 3 - Land acquisition

Goal: auctions/bids, `buy_land`, `sell_land`; windows, engine reserves and fees, competitor bids, closing costs, basis/capital gain, liens, unique parcel/field ids, acquired acres plantable without duplicate ownership.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_land_auctions`, `bid_on_land_auction`, `buy_land`, `sell_land` | committed-artifact |
| Reachable | pass | bids only in `M/A/E`; rejects won/withdrawn lots with `AUCTION_CLOSED` and already-owned parcels with `ALREADY_HELD` | committed-artifact |
| Executed | pass | `bid_on_land_auction` turns a rent/renewal win into a lease + parcel + field, or a sale win into a cash parcel purchase with closing costs | committed-artifact |
| Effective | pass | `parcelClosingCostsCents` 2%, `parcelCapitalGainCents` floors at zero, `parcelMinimumDownPaymentCents` enforces LTV; reserve/fees engine-owned | committed-artifact |
| Observable / recoverable | pass | `get_land_auctions` publishes reserve per acre, neighbour bid preview, window and days to close | committed-artifact |
| Settled / durable | pass | sale asks `lienSaleGuard` first and names `pay_off_lien`/`release_lien`; tax gain posted once via marker | committed-artifact |

## Trace

- Tools: `get_land_auctions`, `bid_on_land_auction`, `buy_land`, `sell_land`.
- Owner symbols: `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents`, `#parcelCapitalGainCents`, `#parcelSaleNetCashCents`, `#revaluedLandQuoteCents`; `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`.
- Night caller: tax land-sale gain application (`applyPendingLandSaleGains`).
- Invariants: unique parcel/field ids, tenure `owned|leased`.
- Ledger/NAV: cash, land asset, capital gain liability.

## Findings

None confirmed.
