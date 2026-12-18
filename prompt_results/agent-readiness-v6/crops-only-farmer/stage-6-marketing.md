# Stage 6 - Marketing

**Verdict: Partially functional.**

The grain outlets exist and settle from engine quotes: `sell_spot`,
`settle_elevator`, `sign_marketing_contract`, `place_limit_order`,
`get_elevator_slots`, `haul_load` and `schedule_delivery` are all registered.
`scheduleHaulBooking` is a helper, not a tool, reached through
`sell_spot {scheduleHaul:true}`, and `sell_product` correctly redirects raw crop
lots. The defects are in lot resolution for liens, scheduled-id allocation, a
harness-error path, and the mixed-unit redirect readout.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| `sell_spot` (markets, phase `E`), `settle_elevator` (logistics, `M/A/E`), `sign_marketing_contract` and `place_limit_order` (markets, `M/A/E`), `haul_load`, `schedule_delivery`, and `get_elevator_slots` (foundation) are registered | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`; `src/farmbench/tools/registry/markets.ts#marketsToolEntries`; `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` | source-verified |
| `scheduleHaulBooking` is a helper in the logistics registry module, not a registered tool; `sell_spot` with `scheduleHaul:true` schedules the haul and returns `DELIVERY_SCHEDULED` without settling | `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` lines ~342-388 | source-verified |
| `sell_product` redirects raw crop lots to the crop-sale tools with a unit-aware redirect instead of an opaque `NOT_FOUND` | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` lines ~962-985; `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` | source-verified |
| `sell_spot` ignores caller price/override keys and echoes them; the quote is the engine market price plus one buyer-standing application | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` lines ~102-122, ~249-261, ~448-476 | source-verified |
| `sell_spot` lien guard resolves the first same-crop lot when no `lotId` is given, while settlement resolves the delivery-preferred lot | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` lines ~219-248 vs ~405-417 (see COF-02) | source-verified |
| `place_limit_order` mints `SCHED-<scheduled.length+1>`; Night removes filled/rejected orders; scheduled ids must be unique | `src/farmbench/tools/registry/markets.ts` line ~410; `src/farmbench/engine/market-system.ts#settleLimitOrdersNight`; `src/farmbench/engine/state/invariants.ts` line ~1398 (see COF-05) | source-verified |
| `settle_elevator` accepts `quantityBu` down to a negative number and reaches `buildSettlementTicket`, whose non-negative assertions throw a `RangeError` classified as `HARNESS_ERROR` | `src/farmbench/tools/registry/logistics.ts` lines ~1607-1610, ~2001; `src/farmbench/engine/elevator.ts#buildSettlementTicket`; `src/farmbench/runner/dispatcher.ts#invokeToolCore` (see COF-08) | source-verified |
| `settle_elevator` prices the persisted lot, ignores caller price/basis/premium, and keys settlement to a state-derived ticket id so a retry is `ALREADY_SETTLED` | `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` lines ~1435-1465, ~1590-1605 | source-verified |
| `cropSaleRedirectFor` reports `lots[0].unit` when no lot is named even for mixed-unit stock | `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` line 39 (see COF-10) | source-verified |
| `sign_marketing_contract` is engine-priced (forward, deferred pay, HTA, basis, min price) and rejects caller prices | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` lines ~434-600 | source-verified |
| Other crop outlets (sell_direct, specialty) guard liens by the actual lot id, unlike the sell_spot precheck | `src/farmbench/tools/registry/market-channels.ts` lines ~715-1010 (`lienSaleStatusForLot`) | source-verified |

## Trace

| Trace field | Result |
| --- | --- |
| Public tool / exact schema | `sell_spot` (crop, quantity/qty, lotId, signalRef, scheduleHaul, truckId), `settle_elevator` (lotId/ticketId or quantityBu+priceCentsPerBu calculator), `sign_marketing_contract` (crop, buyer, type, qty, delivery slot), `place_limit_order` (productId/crop, quantity, inventoryLotId, priceCents, expiresDay), `haul_load` (lot, destination, booking), `schedule_delivery` (buyer, bushels, day), `get_elevator_slots` (read) |
| Registration / availability predicate | One entry each; markets/logistics/foundation groups; no livestock prerequisite; `sell_spot` phase `E` |
| Handler | The registry handlers named above; settlement helpers in `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Engine mutation | Inventory decrement, cash/receivables post, buyer standing, contract position, scheduled limit orders |
| Scheduler / Night caller | Haul work orders run through the scheduler; `src/farmbench/engine/market-system.ts#settleLimitOrdersNight` evaluates limit orders at Night close |
| Persisted state / invariants | Inventory lots, ledger balance, elevator settlement receipts, scheduled items (unique ids), contract state |
| Observation / alert | Spot quote and rank destinations, `DELIVERY_REQUIRED`, `SALE_REQUIRES_LIEN_RELEASE`, `ALREADY_SETTLED`, limit-order Night notices |
| Ledger / NAV | Cash or receivables; moisture shrink, drying fee, grade dockage, freight and queue cost are all deducted before the net is posted; the lot leaves inventory |
| Exact source symbol | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking`, `#rankHaulDestinations`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Evidence class | source-verified |

## Gate classification

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass | All named outlets are registered; `scheduleHaulBooking` is correctly a helper rather than a tool. |
| Reachable | Pass | Opening elevator/storage and cash allow a sale; caller price keys are rejected, not silently ignored. |
| Executed | Pass | Handlers settle through the engine quote and post cash/receivables. |
| Effective | Partial | Lien guard can check a different lot than the one settled ([COF-02](findings-and-fixes.md#cof-02)). |
| Observable and recoverable | Partial | Specific rejection codes and enabling tools exist; the mixed-unit redirect readout misleads ([COF-10](findings-and-fixes.md#cof-10)). |
| Settled and durable | Partial | Receipts are once-keyed, but a non-positive quantity is a harness error ([COF-08](findings-and-fixes.md#cof-08)). |
| Repeatable and economical | Partial | Limit-order ids can collide across placements ([COF-05](findings-and-fixes.md#cof-05)). |

## Stage findings

- [COF-02](findings-and-fixes.md#cof-02) (High): lien guard and preflight resolve
  a different lot than settlement.
- [COF-05](findings-and-fixes.md#cof-05) (High): limit-order scheduled ids can
  collide.
- [COF-08](findings-and-fixes.md#cof-08) (Medium): non-positive `quantityBu` is a
  harness error instead of a validation rejection.
- [COF-10](findings-and-fixes.md#cof-10) (Low): mixed-unit redirect reports the
  first lot's unit.
