# Stage 6 — Marketing

**Scope:** evening `sell_spot`, `settle_elevator`, `sign_marketing_contract`,
`place_limit_order`, `get_elevator_slots`, `haul_load`, `schedule_delivery`;
`scheduleHaulBooking` is a helper, not a registered tool; `sell_spot` with
`scheduleHaul:true`; crop redirect from `sell_product`; freight, shrink, moisture dockage,
liens and collections.

**Frame:** `realism_v1`, `standard`, 365 days; no probe.

## Evidence matrix

| Capability | Public tool/action & schema | Registration & availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Spot sale | `sell_spot` (`crop`, `quantity`/`qty`, optional `lotId`, `signalRef`, `scheduleHaul`, `truckId`, `enforceDelivery`) | `sellSpotToolEntries` order 22, phase `E`, domain `markets` | `sellSpotToolEntries` inline | `settledLotPriceCents` (engine quote + grade/moisture/mycotoxin), `wetLotSettlementAdjustment`, `sellSpotLot`/`sellSpot`, `recordBuyerSale`, friction + queue ledger | direct (Evening tool); no scheduler | lot quantity/value decremented; `elevator.settlements` on `settle_elevator`; receipt | `INVALID_SALE`/`CALLER_PRICING_IGNORED`, `ELEVATOR_REJECTED`, `DELIVERY_REQUIRED`, `SALE_REQUIRES_LIEN_RELEASE`, `ADVICE_SUBJECT_MISMATCH`; lot hold code; `market-sale-paths` | cash/inventory ledger; `marketing` friction; seed-stage no margin | `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; `engine/market-sale-paths.ts#settledLotPriceCents`; `engine/markets.ts#sellSpotLot` | source-verified |
| Elevator ticket | `settle_elevator` (`lotId`, optional `ticketId`, legacy quantity/price preview) | `logisticsToolEntries` order 54, phase `M/A/E` | inline | requires hauled lot (`storageStructureId === 'elevator'`), `assertLotSaleable`, `lienSaleStatusForLot`, `gradedLotSettlementBlock`, `lotSettlementGuard`; `elevatorSettlementTicketId` once key; `buildSettlementTicket` | Night? no — direct completion | `state.elevator.settlements` (ticket, lines, net), lot consumed, quality record | `ALREADY_SETTLED`, `UNKNOWN_LOT`, `NOT_AT_ELEVATOR`, `ELEVATOR_REJECTED`, lien code with `enablingTool` | sale proceeds and fees/tickets via ledger; receivable where applicable | `tools/registry/logistics.ts#logisticsToolEntries`; `engine/elevator.ts#buildSettlementTicket`, `#elevatorSettlementTicketId` | source-verified |
| Haul logistics | `schedule_delivery` (buyer, bushels, deliveryDay), `haul_load` (`lotId`/`crop_id`, bushels) | `logisticsToolEntries` order 53 (schedule_delivery) and order 18 (haul_load), phase `M/A/E` | inline | `scheduleHaulBooking` helper (not registered) books a `delivery` row in `state.scheduled`; `haul_load` requires same-day booking, truck payload/axle gate (`haulLoadGate`), freight; deterministic `L-<order>-ELEV` received lot | scheduler `haul` work order or immediate path; `applyHaulWorkOrder` | `state.scheduled` delivery rows; haul work order; received lot at elevator | `SLOT_REQUIRED`, `SLOT_FULL`, `TRUCK_DOUBLE_BOOKING_CODE`, `INSUFFICIENT_INVENTORY`; `get_elevator_matrix` capacity | freight debit; fuel/wear | `tools/registry/logistics.ts#scheduleHaulBooking`, `#rankHaulDestinations`, `#logisticsToolEntries`; `engine/crop-haul.ts#applyHaulWorkOrder` | source-verified |
| Elevator slots | `get_elevator_slots` | `foundationToolEntries` order 137, domain `competitors` | inline | reads shared elevator slots | — | read-only | slots + NPC occupancy + farm reservation | none | `tools/registry/foundation.ts` | source-verified |
| Forward / marketing contracts | `sign_marketing_contract` (crop, type forward/hta/basis/min_price/deferred_pay, quantity, price/basis, `signalRef`) | `marketsToolEntries` order 37, phase `M/A/E` | inline | `signForwardContract`, clamps floors/basis to `FORWARD_TERM_BANDS`; HTA/basis/min-price; lien checks at delivery; `settleDueCollections` Night | Night `settleDueCollections`; delivery via `sell_spot` with forward price | `state.market.contracts`, receivables, `deliveredQuantity`, `shortfallQuantity`; `contract-delivery` marker | `VALIDATION_ERROR` on stale/forged signal; `PRICE_BASIS` bounds; lien `pay_off_lien` | contract delivery cash, premiums, shortfall penalties; collections | `tools/registry/markets.ts#marketsToolEntries`; `engine/marketing-contracts.ts#signForwardContract`, `#settleDueCollections` | source-verified |
| Limit orders | `place_limit_order`, `amend_limit_order`, `cancel_limit_order` | `marketsToolEntries` order 49, phase `M/A/E` | `placeLimitOrder` | places a dated intent in `state.scheduled` (`kind: 'limit_order'`); no cash/inventory at placement | Night `settleLimitOrdersNight` (market system) is the only executor | `state.scheduled` limit-order rows; bounded notices | `LIMIT_ORDER_REJECTED`/`LIMIT_ORDER_LOT_MISSING`; observation `parkedOrders` crossing badge | fill via `sellSpot` quote at Night | `engine/market-system.ts#settleLimitOrdersNight`; `engine/markets.ts#spotQuoteForLot` | source-verified |
| Crop redirect | `sell_product` with a crop product | `marketsToolEntries` order 52/`sell_product`, phase `M/A/E`; `cropSaleRedirectFor` | inline | `cropSaleRedirectFor` returns `VALIDATION_ERROR` + redirect payload; no mutation | — | no state change | redirect `['sell_spot','settle_elevator']` or `sell_direct`; unit from `lots[0]` (CRO-07) | none | `tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`; `engine/market-sale-paths.ts` | source-verified |

## Trace

1. **Exposed.** Each marketing tool has exactly one registry entry with phase and schema.
   `scheduleHaulBooking` is a helper (exported from `logistics.ts`, not a registered tool);
   `sell_spot`'s `scheduleHaul` flag routes to it. `sell_product` redirects crop products to
   crop-sale tools with a unit-aware payload; it never falls through to the livestock path
   (catalogs/crop ids and harvest lots are detected).
2. **Reachable.** Evening-only `sell_spot` matches the phase clock. `settle_elevator` needs
   grain at the elevator (booked delivery + `haul_load`), and `haul_load` needs a same-day
   booking. A crops-only farm has the truck/machine inventory from the global opening state;
   no hidden prerequisite blocks a first sale.
3. **Executed.** `sell_spot` derives the quote from `marketPrice` (catalog + market state) and
   `settledLotPriceCents`; caller price keys are rejected as `CALLER_PRICING_IGNORED`; buyer
   standing is applied once; moisture, grade, shrink, mycotoxin and delivery queue are priced
   from persisted lot state. `settle_elevator` writes one settlement ticket and consumes the
   lot, with replay keys returned as `ALREADY_SETTLED`. `place_limit_order` is only evaluated at
   Night (`settleLimitOrdersNight`).
4. **Effective.** Settlement consumes the exact lot quality persisted at harvest/storage
   (`effectiveGradeForLot`, `mycotoxinRiskIndex`); lien, graded-lot shelf life, withdrawal and
   byproduct gates run before cash; factorized once-keys stop double postings.
   `sign_marketing_contract` clamps floors/basis and refuses stale/non-crop advice before
   settlement.
5. **Observable and recoverable.** `get_observation` exposes sales slices (`parkedOrders`,
   deadlines, prices, contract state) and `get_elevator_slots` exposes contested capacity.
   Rejections carry specific codes and enabling tools (`pay_off_lien`/`release_lien`,
   `haul_load`, `manage_storage`).
6. **Settled and durable.** Cash, receivables and inventory post once; `elevator.settlements`
   and cost ledger survive save/load; NAV marks inventory and open positions (see stage 7).
7. **Repeatable.** A second season can re-open contracts, place limits and deliver; no
   one-shot lot id collisions.

**Defects relevant to this stage:**
- **CRO-06** — `sell_spot` lien/hold/preflight resolves one lot while settlement picks
  another when `lotId` is absent; lien checks can miss a pledged delivery-preferred lot.
- **CRO-07** — `cropSaleRedirectFor` uses `lots[0].unit` for a mixed-unit crop.
- **CRO-08** — `sign_forward_contract` is emitted as an enabling tool (should be
  `sign_marketing_contract`).
- The markets code cannot be contacted by a caller price: `attemptedSpotPriceArgs` rejects
  `IGNORED_SALE_PRICE_ARGS`, and `settle_elevator` ignores `priceCentsPerBu` etc. when a lot
  id is supplied.

**Stage verdict:** exposed, reachable, executed, effective, durable, with two material
sale-gate defects (CRO-06 High, CRO-07 Medium). Evidence: `source-verified`; no runtime
probe.
