# Stages 6–8: Rank tool, realized buyer, settlement evidence

## Stage 6 — Rank tool

| Field | Value |
|---|---|
| Named symbol | `rankHaulDestinations` (`logistics.ts:442`) |
| Is it a registry tool? | No. Engine helper. |
| Live callers | `logistics.ts:840` (`get_elevator_matrix`), `1028` (`haul_load`), `1526` (`settle_elevator`); `markets-tool-sell-spot.ts:307` (`sell_spot`) |
| Evidence class | source-verified |

The ranking is exposed through the matrix preview and is actually used to choose the destination in `haul_load` (default `ranked[0]?.buyerId`, `logistics.ts:1035-1037`) and in `sell_spot` scheduleHaul (`markets-tool-sell-spot.ts:317-320`). It is **not** used to auto-choose the buyer in `settle_elevator` (finding F33-1).

## Stage 7 — Realized buyer

| Field | Value |
|---|---|
| Realized price | `destinationRealizedPriceCents` (`engine/elevator.ts:1307`) |
| Settlement caller | `logistics.ts:1534-1539` |
| Cash posting | `sellSpotLot` (`logistics.ts:1868-1879`), queue idle (`1905-1924`) |
| Reconciliation | ticket vs posted cash (`1951-1967`) |
| Evidence class | source-verified |

If `dest` matches a ranked offer, its premium/basis is folded into the realized price (`elevator.ts:1320-1335`), and that price is what `sellSpotLot` pays. If `dest` is not ranked, offers are passed empty (`logistics.ts:1536`) and realized price collapses to the raw market quote with zero premium/basis. The ticket is reconciled against the cash actually posted and fails closed on any variance (`logistics.ts:1944-1967`), so cash matches the quoted ticket, but the quoted ticket may omit the buyer's premium when the destination was not explicitly ranked.

## Stage 8 — Settlement and evidence

The value is not cosmetic: destination premium/basis reaches cash through the sale price, queue idle is a separate ledger posting, and settlement is persisted with a replay key (`elevator.ts:1252-1292`, `logistics.ts:1968-1975`). Freight is charged on `haul_load` (`logistics.ts:1057-1066`), not at settlement, so the ranked net revenue is a whole-haul-plus-sale view rather than a single posting. No fixed-seed run was executed; the 365-day economic outcome is **not re-probed**.
