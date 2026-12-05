# Stage 6 — Harvest and sale

Seed 1 (planned, not executed) · single-ruleset baseline · default opening farm state · 365-day horizon.

## Evidence matrix

| Tool / schema | Registration & availability | Handler → mutation | Scheduler / Night caller | Persisted state | Observation | Ledger / NAV | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|
| `harvest_field` (phase `*`, hand schema + zone scope) | `fieldWorkToolEntries` order 17 | Closed-window block → `createHarvestWorkOrder` (`registry-work-order-harvest.ts`); refuse partial unzoned harvest at booking | `runScheduler` → `applyCropWorkOrderCompletion` (`crop-completion.ts#applyCropWorkOrderCompletion`) → harvest settlement in `crop-completion-harvest.ts` | Inventory lot `L-${order.id}` (unique per order), field history appended, stand cleared, `settleCropNutrientsAtHarvest` export bounded by pool | Harvest lot report (`harvestReport` with quality history, factors) | Lot `valueCents` = qty × (catalog base × settled value factor − dockage); NAV inventory bucket | source-verified | Pass |
| Grade path | internal | Quality from cumulative stand quality (amendment uptake × intercrop competition × rotation × water/N/P/K sufficiency — Stage 4); `harvestGradeForCrop` (`crop-quality.ts:2682`) bands by moisture/test-weight with per-crop top floor (`topGradeFloorForCrop`); root/forage lots suppress grain test weight | Nightly quality accrual in agronomy | Lot `grade`, `testWeight` (null for roots) | `get_field_status`, lot reads | Priced at sale (below) | source-verified | Pass |
| `sell_spot` (phase `E` only) | `markets-tool-sell-spot.ts#sellSpotToolEntries` order 22, domain `markets` | Bushel-only gate, buyer-standing block, lien guard (`lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE`), certification resolution, elevator drying/shrink only for grain/oilseed lots (`elevatorLot` false otherwise), mycotoxin grade cap via `settlementGradeCapForLot`, then `sellSpotLot` | Night market tick does not re-sell; settlement is synchronous at evening | Inventory consumed once (`consumeInventoryQuantity`), buyer sale recorded | Sale result `{revenueCents, priceCentsPerUnit, …}`; lot gone from status | Cash debit via balanced posting (cash/crop_sales, drying fee to `storage` when applicable); friction posting in tool layer; NAV: cash up, inventory down | source-verified | Pass |

## Trace

Rotation/amendment/cover effects reach value through one chain: nightly cumulative quality (Stage 4 factors) → harvest `settledValueFactor` (quality × grading × contract × disease × forage × frost × sprout × over-N × pollination × pest × worker skill, `crop-completion-harvest.ts` lines 1243–1255) → lot `valueCentsPerUnit` → sale price `min(book value/unit, grade-adjusted engine quote)` in `market-sale-paths.ts#settledLotPriceCents`, further capped in `sellSpotLot` at 2× the authoritative `spotQuoteForLot` and forced to the quote for `sample` grade. Caller prices are echoed as ignored (`IGNORED_SALE_PRICE_ARGS`) and never enter either side; the lot's own book value can only reduce payable cash below the quote, never exceed it (except the documented state-derived sugar-beet factor ≤1.2, not applicable here).

Lot identity: harvest lot id derives from the work-order id (`L-${order.id}`), and haul completion uses deterministic `L-<order.id>-ELEV` (lat.md/crop-operations.md) — duplicate harvest completions cannot mint a second lot for the same order because the scheduler fires completion once per order status transition, and zone commits are idempotent (`commitZone` no-op on replay).

Delivery gates are phase- and infrastructure-aware: `sell_spot` is evening-only; when delivery enforcement is present in state, queue/deferral returns `DELIVERY_DEFERRED` before any posting (tool lines 639–669). Lien and buyer-standing blocks run before certification/cash. Failed sales return the pre-audit state (`state: preAuditState`) — non-destructive.

Field history update (rotation memory for year 2): harvest completion appends the crop-year record consumed by `rotationAcceptance`/`refinedRotationQualityFactor` next season; cover_mix termination writes its once-per-year history record (`withFieldHistoryOncePerCropYear`). This closes the Stage-2 → Stage-6 rotation loop.

## Gate verdict: Pass

Exposed ✓ Reachable ✓ (machine+operator to activate, named in tool description; proposed orders stay proposed with hints) Executed ✓ Effective ✓ (grade/value from persisted quality, not caller labels) Observable ✓ Settled ✓ (once; balanced postings) Durable ✓.
