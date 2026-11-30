# Stage 3 — Land acquisition

**Verdict:** Fully functional. Auction bids, purchase and sale use engine-owned reserves, fees, closing costs and recorded basis, with unique parcel/field ids and plantable fields; no caller-controlled sale economics.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Closing cost / gain / quote | `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents`, `#parcelCapitalGainCents`, `#parcelSaleQuoteCents` | source-verified | pass |
| Auction entries | `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` | source-verified | pass |
| Buy/sell tools | `src/farmbench/tools/registry/leases.ts` (`buy_land`, `sell_land`) | source-verified | pass |
| Caller price ignored | `leases.ts:790-800` (`ignoredArgs` for salePrice/basis) | source-verified | pass |

## Complete trace

- **Exposed:** `bid_on_land_auction`/`buy_land`/`sell_land` registered once with required alternatives.
- **Reachable:** needs catalog parcels/auctions, cash and owner binding authority; growing stands block sale with enabling tools.
- **Executed:** engine reserve + deterministic competitor bids decide auction outcome; settlement is one-time.
- **Effective:** acquired acres materialize as plantable fields with unique ids; recorded basis drives capital gain.
- **Observable/recoverable:** `get_land_auctions`, parcel status disclose windows and fees.
- **Settled/durable:** ownership and basis persist across ticks/year boundary.
- **Repeatable/economical:** a second acquisition cycle works; payback not re-probed.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR`, `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`. Historical stage analysis above is retained; no runtime probe was run.
