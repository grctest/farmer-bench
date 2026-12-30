# Stage 6 — Marketing

**Verdict: Partially functional** (source-verified; not runtime-probed).

Scope: `sell_direct`, `sell_product`, `sign_marketing_contract` / `place_limit_order`, and the
specialty path (`sign_specialty_contract`, `file_specialty_document`, `record_isolation`,
`sample_lot`, `settle_specialty_contract`). Caller prices are ignored and every finished-good
outlet calls the same gate, but `settle_specialty_contract` cannot price a `processed_*` lot
(VA-06), `record_isolation` silently no-ops on unknown ids (VA-03), and a limit order on a
processed product can never fill (VA-08).

## Evidence matrix

| Gate | Tool / schema | Handler & path | Price authority | Sale gates | Ledger | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `sell_product` (`product`, `quantity`) | `tools/registry/markets.ts:1372` → `sellFinishedGoodLot` (`:170`) | `finishedGoodPriceCentsPerKg` register price; flower goods apply persisted florist grade; echo source price keys in `ignoredArgs` | `finishedGoodSaleGate`, `gradedLotSaleGate`, `lienSaleGuard`, per-lot batch/source lineage (`UNKNOWN_LOT`), `lotSettlementGuard` | `sellSpotLot` → `cash` debit / `crop_sales` credit; inventory reduced | source-verified |
| Exposed | `sell_direct` (`channel`, `crop`, `quantity`, `lotId`) | `tools/registry/market-channels.ts:499` | `finishedGoodPriceCentsPerKg` if `processed_*`, else market quote; `settledLotPriceCents` with `bookValueIsCostBasisOnly`; caller price echoed in `ignoredArgs` | `buyerStandingBlock`, `contractReviewBlock`, channel type/crop gate, certification gate, capacity, standing-delivery outcome, `finishedGoodSaleGate`, `gradedLotSaleGate`, lien, moisture/grade; `lotSettlementGuard` | `sellSpotLot` (cash) + direct labour posting (`labor` debit / `cash` credit) + certification premium stage | source-verified |
| Exposed | `settle_specialty_contract` (`lotId`, `contractId`, `quantity`) | `tools/registry/markets-specialty.ts:828` | `marketPrice(market, marketCrop(lot.productId))` — 0 for `processed_*` → `INVALID_SALE` (VA-06) | `byproductSaleGate`, `assertLotSaleable`, `lienSaleGuard`, `lotSettlementGuard`, `finishedGoodSaleGate` (processed branch), identity gates, delivery window, `MISSING_DOCUMENT`, `ALREADY_SETTLED` | `postSpecialtySettlement` (cash + certification premium) | source-verified |
| Exposed | `sign_specialty_contract` / `file_specialty_document` / `sample_lot` / `record_isolation` | `markets-specialty.ts:379, 567, 632, 705` | programme terms + `specialtyIdentityGates`; `cleanoutComplete` / `refugeComplianceMet` / `identityPreservedSettlementCents` (`specialty-contracts.ts:294, 425, 370`) | cleanout hours = 2/machine + 1/bin (`cleanoutHoursRequired`), 50 m isolation, ≤2% off-type; failed lot priced at `failedLotPriceCents` | `record_isolation` mutation only; no cash | source-verified |
| Exposed | `place_limit_order` / `sign_marketing_contract` | `markets.ts:473`; `marketing-contracts.ts:451` | `FORWARD_PREMIUM_BPS = 450`, `forwardOfferPriceCents`; limit fills use `spotQuoteForLot` at Night close | named non-bu lot rejected at placement (`NON_BUSHEL_LOT_CODE`); unnamed processed product accepted and can never fill (VA-08) | `settleLimitOrdersNight` → `sellSpotLot`; `settleDueCollections` (`marketing-contracts.ts:352`) collects deferred receivables at evening, once per scheduled id | source-verified |
| Exposed | `get_lot_provenance` | `tools/registry/quotes.ts:654` | read-only lineage/source lot/traceability readout | — | none | source-verified |

## Trace

1. **`sell_product` finished goods.** For a `processed_*` product, `sellFinishedGoodLot` picks
   an eligible lot (filtering by `finishedGoodSaleGate` / `gradedLotSaleGate`), verifies the
   batch record (`UNKNOWN_LOT` if missing), checks the lien, the batch lineage
   (`processedFromLotId` must match `originBatch.sourceLotId`), the finished-good gate, and the
   shared settlement guard. It then calls `sellSpotLot` with `priceIsStateDerived = true` and the
   register price as the authoritative reference. The ledger posts `cash` debit / `crop_sales`
   credit and removes the quantity from inventory. Every caller price key is echoed in
   `ignoredArgs`.
2. **`sell_direct` finished goods.** `sell_direct` resolves the channel and bypasses the
   `crop_ids` restriction for direct channels selling a finished good (the explicit
   `finishedPrice !== undefined && channel.channel_type === 'direct'` branch). It enforces buyer
   standing, contract review, certification requirement, daily channel capacity, direct labour
   cost, delivery-outcome standing and the finished-good gate. The price is
   `settledLotPriceCents` over the standing-scaled channel price (standing applied once);
   `bookValueIsCostBasisOnly` is set for graded and finished goods so the register quote is the
   price authority. Caller prices are ignored and echoed.
3. **Outlet parity.** The finished-good gate is called by `sell_product`, `sell_direct`,
   `settle_specialty_contract`, the donation outlet (`community.ts:432`), and the limit-order
   Night fill (`market-system.ts:1793`). `sell_spot`/`settle_elevator` are bushel outlets and do
   not price processed goods (no market quote exists).
4. **Forward / limit orders.** `sign_marketing_contract` forwards and `place_limit_order` are
   crop-market instruments; they have no `processed_*` price authority.
   `place_limit_order` rejects a named non-bushel lot immediately, but an unnamed
   `productId: 'processed_*'` order is accepted (`markets.ts:541-586`) and the Night fill's
   `spotQuoteForLot` (`markets.ts:860`) returns 0 for processed ids, so it can never cross and
   silently expires (VA-08).
5. **Specialty path.** `sign_specialty_contract` accepts only published programmes (no processed
   programme). `file_specialty_document` records required documents; `sample_lot` derives the
   persisted identity record and gates; `record_isolation` writes `specialtyIdentity` via
   `withLotIdentity`/`withFieldIdentity`. `settle_specialty_contract` checks the same finished-good
   gate for `processed_*` lots, but resolves price with `marketPrice(market, ...)`
   (`markets-specialty.ts:1346`), which is 0 for processed ids, so a processed lot always fails
   `INVALID_SALE` before settlement (VA-06).
6. **`record_isolation` silent no-op (VA-03).** `withLotIdentity`/`withFieldIdentity`
   (`markets-specialty.ts:163-196`) return the input state unchanged when the id is not found, but
   the handler still returns `code: 'OK'` with `isolationMet: true`. An agent recording isolation
   for a mistyped or not-yet-existing lot id gets a false success.
7. **Collections.** `settleDueCollections` (`marketing-contracts.ts:352`) runs in the evening,
   collects due `kind: 'collection'` scheduled rows once (row removed as it posts cash debit /
   `marketing` credit), and emits a `COLLECTION_RECEIVED` notice. Direct finished-good sales post
   cash immediately, so they do not create receivables.
8. **`send_to_processing` is not a finished-good outlet.** It prices livestock carcasses and
   carcass receivables; finished goods sell only through the outlets above.

## Findings

- **VA-03 (Medium):** `record_isolation` returns `OK` for an unknown lot/field.
- **VA-06 (Medium):** `settle_specialty_contract` cannot price `processed_*` lots.
- **VA-08 (Low):** unnamed processed-product limit orders rest and expire.

