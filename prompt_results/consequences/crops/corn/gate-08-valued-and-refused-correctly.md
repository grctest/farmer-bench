# Gate 8 — Valued and refused correctly

Re-verified 2026-12-29 against current source (unchanged since the 2026-12-28 prior audit).

Verdict: **Partially functional.** One persisted lot-quality truth is consumed by
every corn outlet (spot, elevator, direct, donation, processing, lien/pledge
gates): grade, moisture, DON/germination, storage loss, handling class, pest
contamination and pest/weed pressure. Caller-supplied price/grade or a lot label
cannot upgrade a lot. The remaining caveat is that corn has no zero-payable
`cropQualityRefusal` branch (`cropQualityRefusal` covers `dry_bean` and `barley`);
a mycotoxin-suspect corn lot is discounted to `sample` (0.15) rather than
hard-refused. This is a stated policy gap, not an unclosed caller.

Run identity: seed `1`, ruleset `standard`, canonical `standard` opening, full
observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365-day horizon. Evidence class `source-verified`.

## Trace tuple

| Field | Live evidence |
|---|---|
| Public tool/action and schema | `sell_spot`; `haul_load` + `schedule_delivery` + `settle_elevator`; `sell_direct`; `sell_product` (rejects raw crop lots with redirect); `donate`; `record_collateral_pledge` / `record_lien_release` / `release_lien`; `get_spot_quote`; `get_elevator_matrix`; `get_quality_schedule`; `get_market_channels`. |
| Registration / availability | `markets-tool-sell-spot.ts`, `storage`/`logistics`, `market-channels`, `community`; phase `M/A/E`; `sell_spot`/`settle_elevator` require a matching lot and, for elevator, a same-day booking. |
| Handler | `markets.ts#sellSpotLot`; `logistics.ts#settle_elevator`; `market-channels.ts` direct sale; `community.ts#donate`; `market-sale-redirect.ts#cropSaleRedirectFor` for `sell_product`; `lender.ts#lienSaleGuard` for pledged lots. |
| Engine mutation | `spotQuoteForLot` → `effectiveGradeForLot` → `settledLotPriceCents`; `buildSettlementTicket` for elevator; the lot is consumed and the ledger posted once. |
| Scheduler / Night caller | Night per-pest/age loss and `grainGradeAfterAging` in `market-system.ts`; `applyReputationTermsToSettlement` once per ticket. |
| Persisted state | Lot `grade`, `moisturePct`, `donRiskPct`, `germinationPct`, `bruisePct`, `storageQuality`, `refusalReason`, `storageStructureId`, `coStoredMateRiskIndexes`; settlement tickets and `crop_sales` ledger. |
| Observation / alert | `get_storage_status`, `get_field_status`, sale quote responses include grade/refusal/disposal; `get_quality_schedule` exposes the grade table. |
| Recovery action | `manage_storage` dry/aerate before sale; `donate`/disposal for refused lots; `sell_spot`/`settle_elevator`/`sell_direct` for valued lots. |
| Buyer / disposal gate | `effectiveGradeForLot`, `settledLotPriceCents`, `cropQualityRefusal`, `storagePestBuyerGate`, `lienSaleGuard`, `lotSettlementGuard`, `gradedLotSettlementBlock`. |
| Ledger / NAV settlement | `postLedgerEntry`: `crop_sales` credit + `cash`/`receivables` debit + `storage` fee; NAV removes the lot and recognises cash/receivable; no second sale. |
| Exact source symbol | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `#mycotoxinRiskIndex`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#buildSettlementTicket`; `src/farmbench/engine/markets.ts#spotQuoteForLot`, `#sellSpotLot`; `src/farmbench/engine/storage-logistics.ts#storagePestBuyerGate`; `src/farmbench/engine/crop-quality.ts#cropQualityRefusal`, `#grainGradeAfterStorageDays`; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`; `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`. |
| Evidence class | `source-verified`. |

## Outlet matrix for a corn lot

| Outlet | Grade / refusal | Price authority | Notes |
|---|---|---|---|
| `sell_spot` | `effectiveGradeForLot` (persisted truth) | `settledLotPriceCents` from market base + grade discount + counterparty term | Caller `priceCentsPerUnit` ignored unless state-derived; mycotoxin `sample` locks to authoritative sample quote. |
| `settle_elevator` (after `schedule_delivery` + `haul_load`) | `effectiveGradeForLot`; `buildSettlementTicket` uses the same truth | Ticket net + moisture dock/shrink; caller price/basis/premium echoed as `ignoredArgs` | Handling fee/freight and reputation applied once per ticket; `elevator.ts` has corn/corn_early alias to `corn` for profile. |
| `sell_direct` | `effectiveGradeForLot` | `settledLotPriceCents` | Same refusal/discount matrix; used for channels with weight units; raw grain normally goes spot/elevator. |
| `sell_product` | N/A | N/A | Returns `cropSaleRedirectFor` (`sell_spot`, `settle_elevator`) instead of an opaque NOT_FOUND for raw crop products. |
| `donate` | `lotSettlementGuard`/`lotConsumptionBlock`; no cash minted by design (standing neutralized) | inventory write-off, no `crop_sales` | A refused/damaged lot can be donated or disposed; donation does not bypass a lien/falling grade. |
| `record_collateral_pledge` | `lienSaleStatusForLot` / `lienSaleGuard` blocks sale until release | - | Pledging cannot mint value; `release_lien` needed before sale. |

## Anti-laundering checks

- **Caller price/grade**: `sellSpotLot` takes a `priceIsStateDerived` flag; a
  caller-supplied quote of arbitrary magnitude is replaced by the
  `authoritativeQuote` unless the caller is the engine. For a `sample` grade
  `effectiveGradeForLot` forces the sample quote even if a state-derived price
  differs (`settlementPriceCents` in `markets.ts`).
- **Relabel**: `effectiveGradeForLot` prefers persisted `refusalReason`, crop
  quality refusal, bruise/chilling, co-stored mycotoxin risk, then the caller
  grade. `worstGrade` keeps the worst of multiple grades. `grainGradeAfterDrying`
  is a legitimate engine transition, not a caller label.
- **Lot splitting**: `consumeInventoryQuantity` preserves lot identity on the
  remainder; no path mints a new grade/premium from a split.
- **Insurance / collateral / second sale**: `preventedPlantingEncumbranceAcresForCrop`
  refuses harvest after prevented planting; `lienSaleGuard` refuses pledged lots;
  a second sale finds no lot (`consumeInventoryQuantity` reduces to 0/removes).
- **Donation/feed diversion**: no cash revenue and no `crop_sales`; the food bank
  transfer is bounded by `FOOD_BANK_DAILY_INTAKE_CAP_UNITS`.

## Policy caveat

`cropQualityRefusal` has explicit zero-payable rows for `dry_bean` (22% moisture,
splits, foreign material) and `barley` (malting DON), and **no corn branch**.
For corn, `mycotoxinRiskIndex >= 50` gives `effectiveGradeForLot === 'sample'`,
which `settledLotPriceCents` discounts by `GRADE_DISCOUNTS.sample = 0.15`; only
an explicit persisted `refusalReason` makes the lot zero-payable. This is a
design/coverage choice to flag (Low), not a caller upgrade path. Everything else
in the matrix applies the same truth to every outlet.
