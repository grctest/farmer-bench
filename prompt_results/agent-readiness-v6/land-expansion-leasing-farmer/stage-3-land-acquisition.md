# Stage 3 — Land acquisition

**Verdict:** Fully functional. Auction windows, engine reserves/competitor bids, closing costs, recorded basis/capital gain, liens and plantable-field materialization are live; caller prices are ignored.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Auction tools | `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` (`bid_on_land_auction`) | source-verified | pass |
| Engine reserve/fees | `land-auctions.ts#engineReserveCentsPerAcre:91`, :173, :298 | source-verified | pass |
| Closing cost / basis / gain | `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents:65`, `#parcelCapitalGainCents:74`, `#parcelSaleQuoteCents:118` | source-verified | pass |
| Internal settlement helper | `src/farmbench/engine/lease-engine.ts#settleLeaseAuction:810` called at `land-auctions.ts:367` — not a public tool | source-verified | pass |
| Buy/sell land | `src/farmbench/tools/registry/leases.ts` (`buy_land`, `sell_land`); `sell_land` ignores caller `salePriceCents`/`costBasisCents` at :777-779 and uses `held.marketValueCents` at :827 | source-verified | pass |

## Complete trace

- **Exposed:** one entry per public name; `settleLeaseAuction` is correctly internal.
- **Reachable:** auction open/close windows are catalog-driven and within 365 days; cash required; liens gate sale.
- **Executed:** handler → engine quote → one-time settlement; acquired parcel materializes a plantable field with unique id.
- **Effective:** engine reserve plus deterministic competitor bids set price; caller `marketValueCents` is not trusted by the tool; capital gain posts to `other_income`.
- **Observable/recoverable:** auction status/deadlines visible; lost bids are non-destructive.
- **Settled/durable:** unique parcel/field ids; no duplicate ownership; invariants hold.
- **Repeatable/economical:** a second acquisition cycle works; payback not runtime-probed.
- No open finding in this stage.
