# Stage 6 — Execution

**Stage verdict: Fully functional** (technical only; runtime not re-probed).

All four crop outlets the persona can use — spot, direct, elevator (haul + settle) and forward — are registered, reachable, engine-priced, and settle through persisted once-only keys. Caller-supplied price marks are rejected or echoed as ignored; grades and units are re-derived from persisted lot truth.

## Evidence matrix

| Gate | Evidence | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | `sell_spot` (order 22, phase `'E'`, domain `markets`), `sign_marketing_contract` (markets), `schedule_delivery` (order 53, `'M/A/E'`), `haul_load` (18, `'M/A/E'`), `settle_elevator` (54, `'M/A/E'`), `sell_direct` (`market-channels.ts#466`) — one entry each, no placeholders. | `registry/markets-tool-sell-spot.ts#124–131`; `registry/logistics.ts#944–949,1296–1301,1404–1409`; `registry/market-channels.ts#466` | source-verified |
| Schema | Generated closed keys: `sell_spot` includes `lotId`, `quantity`, `signalRef`, `scheduleHaul`, caller-price aliases; `settle_elevator` includes `lotId`, `ticketId`, `quantityBu`, `priceCentsPerBu` (preview-only); `haul_load` includes `lotId`, `bushels`, `dest`, `fieldId`; `schedule_delivery` includes `bushels`, `dest`, `deliveryDay`. | `input-schema-fallbacks.json` per tool | source-verified |
| Reachable | `sell_spot` evening only; elevator actions need a same-day delivery booking and a bushel lot; `haul_load` requires a capable free machine/operator or returns `PENDING_RESOURCES` with enabling tools; pledged lots gated by `lienSaleStatusForLot`. | `logistics.ts#996–1015,1108–1228`; `markets-tool-sell-spot.ts#232–247`; `engine/lender.ts#lienSaleStatusForLot` | source-verified |
| Executed | `sell_spot` resolves a graded lot and calls `sellSpotLot` with engine quote; `haul_load` creates and binds a `haul_grain` work order, consumes the delivery booking, charges freight; `settle_elevator` requires `storageStructureId==='elevator'`, prices from `marketPrice` + ranked buyer terms, and posts once. | `markets-tool-sell-spot.ts#632–785`; `logistics.ts#1134–1246,1466–1665`; `engine/crop-haul.ts#583` | source-verified |
| Effective | `settledLotPriceCents` re-derives grade from persisted DON/germination/bruise/moisture, caps lot book value at the grade-adjusted engine quote, and applies dock once; `sell_spot` rejects `IGNORED_SALE_PRICE_ARGS` before cash moves; advice shifts are capped at 100 bps. | `engine/market-sale-paths.ts#476–705`; `markets-tool-sell-spot.ts#249–261,698–719` | source-verified |
| Observable | `manage_markets action=bid` returns a lot-anchored quote with `enablingTool: sell_spot`; elevator results expose queue, freight, work order and activation hints; missed windows emit `DELIVERY_WINDOW_MISSED` notices with enabling tools. | `market-rhythm.ts#151–171`; `logistics.ts#1257–1290`; `engine/market-system.ts#1057–1099` | source-verified |
| Settled/durable | `elevatorSettlementTicketId` + `state.elevator.settlements` reject replay by lot id or echoed ticket id; `sellSpotLot` consumes the named lot; receivables/collections and missed-window penalties post once. | `logistics.ts#1433–1465`; `engine/marketing-contracts.ts#323,832–1040`; `engine/market-system.ts#1023–1117,548–552` | source-verified |
| Repeatable | `applyHaulWorkOrder` is called from live completion paths; Night `settleDueForwardContracts`, `settleDueProcessing`, `applyDeliveryWindowMisses` and `settleDueCollections` have live callers. | `engine/crop-operations.ts#32`, `engine/crop-completion.ts#28`; `engine/market-system.ts#548–552`; `engine/marketing-contracts.ts#1040` | source-verified |

## Complete trace

| Public tool / action | `sell_spot`, `sign_marketing_contract`, `schedule_delivery`, `haul_load`, `settle_elevator`, `sell_direct`. |
|---|---|
| Exact schema | As in matrix. `settle_elevator` legacy `quantityBu`/`priceCentsPerBu` path returns `PREVIEW_ONLY` with no mutation. |
| Registration & availability | `markets`/`logistics`/`market-channels` domains; phase gates as above; no hidden state required beyond booking/grade/lien prerequisites that emit actionable codes. |
| Handler | `markets-tool-sell-spot.ts`, `markets.ts#marketsToolEntries`, `logistics.ts`, `market-channels.ts`. |
| Engine mutation | Lot quantity decrement, ledger `crop_sales`/`cash`, buyer standing, receivables, work orders, scheduled bookings, elevator settlement rows. |
| Scheduler/Night caller | `engine/scheduler/index.ts#applyHaulWorkOrder` path; Night `market-system.ts` settlement chain; `finance-system.ts` collection sweep. |
| Persisted state & invariants | Inventory, ledger, `state.elevator.settlements`, `extendedSystems.marketSalePaths`, scheduled items, work-order status transitions. |
| Observation/alert | `NOTICE-MARKET-REPORT-*`, `NOTICE-DELIVERY-MISSED-*`, queue/standing notices, `enablingTool` hints. |
| Ledger/NAV settlement | Cash debited/credited via `postLedgerEntry`; `crop_sales` income, `marketing` freight/dockage/penalties; `accountBalanceCents` reconciles `finance.cashCents`; `scoreFarmRun` reads posted balances. |
| Evidence class | source-verified (static). Runtime not re-probed. |

## Explicitly verified non-findings

- Caller-price rejection for spot is live (`CALLER_PRICING_IGNORED`, `markets-tool-sell-spot.ts#249–261`); elevator ignores/previews caller prices (`logistics.ts#1416–1431`); direct channel pricing is engine-derived (`engine/direct-channels.ts#directSalePriceCents`). [source-verified]
- `bushelOnlyLotBlock` prevents a bunch/ton lot from entering bushel outlets; `sellSpotLot` validates precision against the persisted lot unit. [source-verified]
- Elevator settlement replay is guarded by a state-derived ticket id and also by an echoed `ticketId`. [source-verified]
- Delivery-window misses charge 8c/bu, dock standing once, remove the booking, and post a realized loss. [source-verified]
- No finding is raised in this stage.
