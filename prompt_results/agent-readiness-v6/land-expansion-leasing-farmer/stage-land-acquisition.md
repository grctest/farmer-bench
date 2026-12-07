# Stage 3 — Land acquisition

The agent should be able to buy/sell land and bid in auctions with engine reserves, fees, closing costs, recorded basis and unique parcel/field ids.

Verdict: **Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `get_land_auctions` (`src/farmbench/tools/registry/land-auctions.ts:123`), `bid_on_land_auction` (`:236`), `buy_land` (`src/farmbench/tools/registry/leases.ts:738`), `sell_land` (`leases.ts:993`). | source-verified |
| Engine-owned prices | `parcelClosingCostsCents` (`src/farmbench/engine/parcel-transfers.ts:85`), `parcelCapitalGainCents` (`:94`), `parcelSaleQuoteCents` (`:138`). | source-verified |
| Executed | Auction outcomes recorded; internal `settleLeaseAuction` is not an agent tool (per prompt), so the public bid path is the only entry. | source-verified |
| Effective | Acquired parcel materializes a plantable field with a fresh `fieldId` (`leases.ts:448-467`). | source-verified |
| Unique ids | `leaseIdentityConflict` / next-sequence ids guard duplicates (`leases.ts:425-438`). | source-verified |
| Liens | Sale consults `lienSaleGuard` (`lender.ts:815`). | source-verified |

## Trace

- Tool/action: `bid_on_land_auction`, `buy_land`, `sell_land`.
- Engine mutation: `state.land.parcels`, `state.fields`, ledger.
- Scheduler/Night: auction close processed by land-auction Night; closing costs at transfer.
- Persisted state/invariants: parcel/field ids, basis.
- Observation: auction status and outcomes.
- Ledger/NAV: closing costs and capital gain; purchased land counted in NAV.
- Source symbols: `parcel-transfers.ts#parcelClosingCostsCents`, `#parcelCapitalGainCents`, `#parcelSaleQuoteCents`.
- Evidence class: source-verified.
