# Stage 4 - Settlement

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365.
Runtime not re-probed. All claims source-verified.

## Evidence matrix - `settle_elevator` lot path

| Trace field | Value |
|---|---|
| Tool | `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:1414`) |
| Phase | `M/A/E` |
| Schema | generated closed fallback (`lotId|lot_id|ticketId`, `quantityBu`, `priceCentsPerBu`, `discountCents`, `dryingCents`, `dest|destination`, `inspect`) |
| Handler | `logistics.ts:1429-2130` |
| One-posting guard | state-derived `ticketId` plus echoed receipt id (`:1447-1488`), `ALREADY_SETTLED` |
| Lot gates | exists (`:1487-1492`), saleable moisture/ornamental (`assertLotSaleable`, `:1493-1501`), lien (`lienSaleStatusForLot`, `:1502-1518`), at elevator or `NOT_AT_ELEVATOR` (`:1519-1562`), buyer standing/blacklist (`:1574-1591`), grade/mycotoxin cap, queue deferral `DELIVERY_DEFERRED` (`:1618-1634`) |
| Price authority | `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts`), caller `priceCentsPerBu`/`basis`/`premium` read but ignored (`logistics.ts:1595-1608`) |
| Postings | `sellSpotLot` (`markets.ts`), extra grade dockage (`:1930-1955`), queue idle cost (`:1957-1975`), one ticket reconciliation to posted cash (`:2010-2028`) |
| Reconcile failure | `SETTLEMENT_RECONCILIATION_FAILED` with unchanged state |

The no-lot calculator returns `PREVIEW_ONLY` with no mutation
(`logistics.ts:1436-1445`) - it is not a sale.

## Grade / caller-price integrity

`settledLotPriceCents` and `gradeDiscountFromPriceCents` are the engine value
owners (`market-sale-paths.ts`); the settlement builds its ticket from the raw
quote plus the grade haircut line while cash is posted from the engine price
(`logistics.ts:1880-1910`). Caller marks cannot raise the price.

## Outlet parity

| Outlet | Lien gate | Saleable gate | Standing gate | Engine price |
|---|---|---|---|---|
| `settle_elevator` | `lienSaleStatusForLot` (`logistics.ts:1492`) | `assertLotSaleable` (`:1493`) | `buyerStandingBlock` (`:1576`) | `settledLotPriceCents` |
| `sell_spot` | `lienSaleGuard` on lot and crop (`markets-tool-sell-spot.ts:251-278`) | bushel-only blocks + lot hold (`:150-160,415-440`) | `buyerStandingBlock` on elevator and dest (`:211-228,300-315`) | `settledLotPriceCents` |
| `sell_direct` | `lienSaleStatusForLot` (`market-channels.ts:781,815`) | grade acceptance (`:797`) | `buyerStandingBlock` (`:490`) | channel premium over spot |
| `sell_product` | redirects crop lots via `cropSaleRedirectFor` (`market-sale-redirect.ts:27-55`) | - | - | - |
| `settle_specialty_contract` | contract path (`markets-specialty.ts:811`) | contract gates | contract gates | contract terms |

All three consumed-lot outlets consult the same lien authority
(`lienSaleStatusForLot` -> `lienSaleDecision`,
`src/farmbench/engine/lender.ts:851-930`), so a pledged lot is refused
identically. No outlet was found accepting a caller price mark for a real lot.

## Verified defect

- **E30-R3 (Low):** the `get_elevator_matrix` preview ticket
  (`logistics.ts:870-893`) omits stages the real settlement applies - scale
  shrink (`elevatorScaleShrink`, `logistics.ts:1668-1695`), severe-moisture
  rejection (`ELEVATOR_REJECTED`), the mycotoxin grade cap, inspection reveal
  and the certification premium. `settlementCents` in the preview can therefore
  overstate the real ticket.

## Stage verdict

**Fully functional for settlement (source-verified)** with one preview-fidelity
gap. The lot path is engine-priced, lien-guarded, replay-guarded and
reconciled to posted cash.
