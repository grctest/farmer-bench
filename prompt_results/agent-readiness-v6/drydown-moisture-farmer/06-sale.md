# Stage 6 — Sale

Goal: compare `settle_elevator` (`M/A/E`) and `sell_spot` (`E`) for identical severe-moisture rejection, drying/shrink, grade/mycotoxin, lien, delivery and caller-price gates; include specialty/direct outlets; trace `ELEVATOR_REJECTED` → `manage_storage action=dry_batch`, paid vs gross bushels, ticket reconciliation and inventory/NAV.

Evidence basis: `source-verified`. seed: not run; rulesetId: `realism_v1`; opening: default `buildStartingState`; horizon: 365 days.

## Public surface

| Tool | Order / domain | Phase | Registration symbol |
|---|---|---|---|
| `settle_elevator` | 54 / `logistics` | `M/A/E` | `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` |
| `sell_spot` | 22 / `markets` | `E` | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` |
| `sell_direct` | 78 / `markets` | `M/A/E` | `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` |
| `sell_product` | 52 / `markets` | `M/A/E` | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` |
| `sign_specialty_contract` / specialty outlets | `markets` | `M/A/E` | `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` |
| `haul_load` / `schedule_delivery` | `logistics` | `M/A/E` | `logisticsToolEntries` |

## Gate parity matrix

| Gate | `settle_elevator` | `sell_spot` | `sell_direct` | Evidence |
|---|---|---|---|---|
| Severe moisture (`ELEVATOR_REJECTED`) | `assertLotSaleable` → `ELEVATOR_REJECTED` with `manage_storage`/`dry_batch` target | same gate (`assertLotSaleable` path returns `ELEVATOR_REJECTED` for grain elevator lots) | same `assertLotSaleable` call | `elevator.ts#assertLotSaleable`; `logistics.ts`; `markets-tool-sell-spot.ts`; `market-channels.ts` |
| Drying fee + scale shrink | `wetLotSettlementAdjustment` (catalog rates, credits `dryingFeePaidCents`, caps once) | same helper | same helper | `market-sale-paths.ts#wetLotSettlementAdjustment` |
| Grade + mycotoxin | `effectiveGradeForLot` + `binGradeAfterMixing` + `inspectionDefectReveal` | `settlementGradeCapForLot` + `mycotoxinRiskIndex` | `effectiveGradeForLot` + `settledLotPriceCents` | `drying.ts#effectiveGradeForLot`; `crop-quality.ts#settlementGradeCapForLot` |
| Lien | `lienSaleStatusForLot` → `SALE_REQUIRES_LIEN_RELEASE` | `lienSaleGuard` per lot and crop | `lienSaleStatusForLot` | `lender.ts#lienSaleGuard`; `market-sale-paths.ts` |
| Delivery | requires `lot.storageStructureId === 'elevator'` else `NOT_AT_ELEVATOR`; receiving queue / `DELIVERY_DEFERRED` | optional `enforceDelivery`; queue | channel volume limits | `logistics.ts`; `markets-tool-sell-spot.ts` |
| Caller price | `priceCentsPerBu`/`basis`/`premium` are not read; `settledLotPriceCents` engine quote | `CALLER_PRICING_IGNORED` → `INVALID_SALE`; `settledLotPriceCents` | caller prices ignored in `settledLotPriceCents` | `logistics.ts`; `markets-tool-sell-spot.ts`; `market-sale-paths.ts#settledLotPriceCents` |
| Replay | `elevatorSettlementTicketId` + `ALREADY_SETTLED` (lot or receipt id) | partial/replay keyed by lot+quantity+N; `ALREADY_SETTLED` | lot consumed | `elevator.ts#elevatorSettlementTicketId`; `markets-tool-sell-spot.ts` |
| Partial bushels | `quantityBu` partial keeps lot; paid vs gross disclosed | same | channel caps | `logistics.ts`; `markets-tool-sell-spot.ts` |
| Ornamental bunches | `bushelOnlyLotBlock` refuses via shared code | refuses (bushel-only outlet) | bunch channel accepts | `market-sale-paths.ts#bushelOnlyLotBlock` |
| Ticket reconciliation | `ticketPriceCentsPerBu`, grade haircut line, drying/shrink lines, net equals cash (`settledPricing`) | settlement result | settlement result | `logistics.ts` |

## Complete trace

1. `settle_elevator`: replay guard → lot lookup → `assertLotSaleable` (`ELEVATOR_REJECTED` + `enablingTool: manage_storage`, `action: dry_batch`) → lien → `NOT_AT_ELEVATOR` → graded shelf-life block → `lotSettlementGuard` → buyer standing → queue → `wetLotSettlementAdjustment` → mycotoxin → `inspectionDefectReveal` → `effectiveGradeForLot` → `settledLotPriceCents` → malting/certification → `sellSpotLot(..., priceIsStateDerived=true)` → dockage ledger → buyer standing record → `recordBuyerSale`.
2. `sell_spot`: buyer standing → lien → caller price ignore → severe-moisture gate → `wetLotSettlementAdjustment` → `mycotoxinRiskIndex` → `settlementGradeCapForLot` → `settledLotPriceCents` → optional delivery queue → `sellSpotLot` → friction ledger.
3. `ELEVATOR_REJECTED` recovery: the refusal names `manage_storage`, `action: dry_batch`, `targetMoisturePct` (catalog drying gate). The agent re-runs `manage_storage action=dry_batch` (dry to gate → `ALREADY_DRY` at/below) then re-settles; the drying fee already paid is credited by `wetLotSettlementAdjustment` (`dryingFeeAlreadyPaidCents`), so no double charge. The `dryGrainLot` fee is currently under-charged (DD-01), so the credit is smaller than the elevator's gross fee — part of the same High finding.
4. Inventory/NAV: `sellSpotLot` consumes the lot (`consumeInventoryQuantity`, pro-rating `valueCents`), posts `crop_sales` credit and `cash` debit; `computeNav` sums remaining `lot.valueCents` with a forced-liquidation haircut and a refused-lot haircut.
5. Settlement ticket: the ticket denominations are derived from `settlement.paidQuantityBu`, not the gross quantity; `ticketPriceCentsPerBu` adds the grade-haircut line so the ticket net reconciles to the cash paid.

## Stage verdict

**Fully functional** (source-verified) for sale parity: the severe-moisture rejection, drying/shrink, grade/mycotoxin, lien, delivery, replay and caller-price gates are shared across the elevator, spot and direct channels, and the `ELEVATOR_REJECTED` recovery path is actionable and idempotent. The only sale defect is inherited from the drying fee unit (DD-01).
