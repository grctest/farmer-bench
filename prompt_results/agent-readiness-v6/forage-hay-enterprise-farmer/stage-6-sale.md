# Stage 6 — Sale

Audit run header: seed=1 (`--seed 1`) | ruleset=realism_v1 (standard) |
opening=standard `buildStartingState` (F-001, 40 ac, $100,000 cash) |
horizon=365 days (Y0 D1..D365) | runtime=not re-probed.

## Scope

`sell_forage` for `hay` or `silage`; verify lot selection, quantity units,
catalog price, tested RFV adjustment, caller-price rejection, lien gate,
inventory consumption and cash posting. Do not assume `sell_spot` handles hay.

## Trace

| Gate | Finding | Evidence class |
|---|---|---|
| Exposed | `sell_forage` is registered once in `src/farmbench/tools/registry/markets.ts#marketsToolEntries` at order 51.9 (`markets` domain, phase `M/A/E`), exported through `TOOL_REGISTRY`. Its schema is generated from `fallbackArgKeysFor` (keys include `product`, `productId`, `quantityKg`, `quantity`, `lotId`, `inventoryLotId`, `crop`, plus COMMON keys). | source-verified |
| Reachable | `availableToolsForState` has no prerequisite/availability predicate. The lot must exist in `state.inventory` with `productId` = `hay`/`silage` and enough quantity (`INVENTORY_SHORT`). When `lotId` is omitted and more than one eligible lot exists the call is refused with `candidateLotIds`. There is no automatic first-lot sale. | source-verified |
| Executed | Dispatcher validation → handler: `product` must be `hay`/`silage` (`VALIDATION_ERROR`), positive `quantityKg`, lot selection/lookup, then `lotConsumptionBlock` (`requireTraceability = residueTestRequired(product)` → false for hay), `lienSaleGuard` (`SALE_REQUIRES_LIEN_RELEASE`), `contractReviewBlock`, `lotSettlementGuard` (graded/byproduct; food safety and lien already checked), `forageLotSaleBlockReason` (`WET_BALING_COMBUSTION_RISK`), catalog lookup (`NOT_FOUND`), pricing via `settledLotPriceCents`, certification via `resolveCertificationSale`, then `sellSpotLot(..., priceIsStateDerived = true)`. | source-verified |
| Effective — price | Market price = catalog `hay` 18 c/kg or `silage` 6 c/kg (`products/feed.json`) × `clamp(rfv/100, 0.6, 1.2)` where `rfv = inventoryLot.testedRfv ?? 100` × `(1 − clamp(storageQuality.storageLossPct))`. `settledLotPriceCents` then takes `min(book value per kg, grade-adjusted market)` (`lot.valueCents` was itself revalued by the same RFV on resolve), so the tested RFV applies once in the realized price rather than compounding. Grade discounts apply (`US No. 1` 0, `US No. 2` 0.02, `sample` 0.15). Caller price keys (`priceCents`, `price`, `valueCents`, `markCents`, …) are in `IGNORED_SALE_PRICE_ARGS`, excluded from the schema and echoed in `ignoredArgs`. | source-verified |
| Effective — lot | `sellSpotLot` calls `consumeInventoryQuantity` (pro-rata value write-off), posts `cash` debit and `crop_sales` credit for the revenue (`settlementAccount: 'cash'`, `dryingFeeCents: 0`, `paidQuantity = quantity`), and then synchronizes the forage seam: it sets the matching `ForageLotRecord.quantityKg` to the remaining inventory quantity and marks it `depleted` when zero. `sell_forage` echoes a conflicting caller `cropId`/`crop` when the lot's persisted `storageQuality.cropId` exists (F23-01 fix) and uses the persisted provenance crop for certification. | source-verified |
| Outlet parity | `sell_spot` is a bushel-only elevator outlet (`bushelOnlyCropBlock` / `bushelOnlyLotBlock`), so hay/silage cannot settle there; `sell_forage` is the intended weight-unit outlet. `sell_product` redirects raw crop lots to `sell_spot`/`sell_direct` rather than accepting hay. | source-verified |
| Settled/NAV | Cash increases, `crop_sales` credits, inventory decreases; the scoring inventory bucket shrinks with it (stored hay counted once). No ledger `inventory` credit is posted because harvest-side crop lots never debited the ledger inventory account; the double-entry stays balanced (`cash` debit = `crop_sales` credit). | source-verified |

### Rejection/recovery paths

| Condition | Code / result |
|---|---|
| `product` not hay/silage | `VALIDATION_ERROR` with reason |
| quantity ≤ 0 / non-finite | `VALIDATION_ERROR` |
| multiple candidate lots, no `lotId` | `VALIDATION_ERROR` + `candidateLotIds` |
| lot missing / wrong product / short | `INVENTORY_SHORT` |
| food-safety / graded hold | propagation of the shared block code + `enablingTool` |
| pledged lot | `SALE_REQUIRES_LIEN_RELEASE` |
| contract review open | `contractReviewBlock` code + `enablingTool` |
| wet/unsaleable bale | `WET_BALING_COMBUSTION_RISK` |
| `settledLotPriceCents` refusal | refusal code with `payableCents: 0` and disposal data |

All paths are non-destructive (state returned unchanged on rejection).

## Defects found in this stage

- **F-09 (Medium)** — argument discoverability: the description does not name
  the required `product` argument, the schema accepts the common `crop` key
  (which other sale tools use for the commodity), and the handler deliberately
  does not treat `crop` as the product. `sell_forage` called with
  `{crop:'hay', quantityKg: 100}` returns `VALIDATION_ERROR` with
  `{product: undefined}`, and the `crop` value is only read as provenance after
  a product has already been supplied.
- F23-01 is **source-verified fixed** (`storageQuality.cropId` is preferred and
  a conflicting caller `cropId` is echoed in `ignoredArgs`).

## Stage verdict

**Functional in source; runtime not re-probed.** Lot selection, RFV pricing
(once), caller-price rejection, lien/contract/settlement gates, inventory
consumption, seam synchronization and cash/sales posting are all in the current
source. The `product` vs `crop` argument trap is a real agent-friction defect.
