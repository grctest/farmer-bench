# Stage 8 — Sale and outlet gates

Result: **partially functional** (source-verified). The dedicated outlet is
caller-proof and lien-gated; a refused fruit lot can still be destroyed through
the donation (and value-added processing) disposal branch without the lien gate
(PG-02). Not runtime-probed, and no grape lot exists in a 365-day run.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `sell_perennial_fruit`, order 150.55, `field_work`, phase `M/A/E`; schema-less hand-written entry whose provider schema is generated from `COMMON_TOOL_ARG_KEYS` (includes `lotId`/`lot_id`); no required-args alternative. | source-verified |
| Reachable | Requires an existing FRUIT lot; no other prerequisite. `lotId` alias admitted by `normalizeToolArgKeys` (`lot_id → lotId`, original retained). | source-verified |
| Executed | Inline handler → `sellPerennialFruitLot(state, lotId, clock)`; no external quote, no work order. | source-verified (dispatcher not probed) |
| Effective | `revenueCents = lot.valueCents`; `priceCentsPerUnit = round(valueCents/quantity)` is a disclosure, not an input; one `cash` debit / `crop_sales` credit; lot quantity consumed. | source-verified |
| Observable | Success data discloses grade, sale basis, holding window, provisional tags; refusal codes specific. | source-verified |
| Settled/durable | `finance.cashCents` re-derived from ledger; inventory decreased once; no receivable. | source-verified |
| Repeatable | Consuming the lot prevents resale; a second call returns `NO_SUCH_LOT`. | source-verified |

## Complete trace

- **Authority.** `engine/perennial-blocks.ts#sellPerennialFruitLot`
  (`:1125-1248`):
  - `bushelOnlyLotBlock(lot)` → `FLOWER_BUNCH_ONLY` (shared with grain paths);
  - undefined lot / non-perennial product / quantity ≤ 0 → `NO_SUCH_LOT`;
  - `isFruitInstantSaleBasis` → `INSTANT_SALE_ONLY` (relabelled cooled lot);
  - `FRUIT_REFUSED_GRADES = ['sample']` → `QUALITY_REFUSED`;
  - `lienSaleGuard(applications, lot.id)` → `SALE_REQUIRES_LIEN_RELEASE`;
  - `priceCentsPerUnit = Math.round(lot.valueCents / lot.quantity)`, safe-integer
    and positive; `revenueCents = lot.valueCents` (book value, no caller price);
  - `postLedgerEntry`: `cash` debit, `crop_sales` credit once;
  - `consumeInventoryQuantity(state.inventory, lot.id, lot.quantity)`.
- **Other outlets.** `tools/registry/community.ts#disposeRefusedLotForDonation`
  (`:221-250`), `tools/registry/value-added-processing.ts` (`:50-63`) and
  `tools/registry/market-channels.ts#disposeRefusedLotForForcedSale`
  (`:212-233`) route refused fruit lots to `disposePerennialFruitLot`, which
  posts a 2,500¢ `losses`/`cash` pair and removes the lot.
  `market-channels.ts:715-722` checks `lienSaleStatusForLot` before forced-sale
  disposal, but `community.ts` has no lien check at all and
  `disposePerennialFruitLot` itself has no `lienSaleGuard` (PG-02).
- **No bypass via spot/direct/elevator.** `grape` is absent from `CROP_IDS` and
  from catalog prices, so catalog-validated sale outlets cannot price a fruit
  lot; the dedicated outlet is the settle path (source-verified).
- **Instant-sale basis.** `FRUIT_INSTANT_SALE_BASIS` (`:308-312`) stamps
  `saleBasis: 'instant-sale'`, `holdingWindow: 'none'`, discount 0; no cooler
  seam is read.
- **Lien authority.** `engine/lender.ts#lienSaleGuard` (`:844-849`) delegates to
  `lienSaleDecision`, whose `enablingTool` is `pay_off_lien` until payoff, then
  `release_lien`. `sellPerennialFruitLot` uses the guard but drops the enabling
  tool from its result (PG-14).
- **Ledger/NAV.** Sale converts inventory NAV to cash at the same book value;
  no receivable, no second posting.

## Defects

- **PG-02 (High):** a pledged `sample`-grade fruit lot can be destroyed via
  `donate` (and via the processing disposal branch) without a lien release.
  Fix in `disposePerennialFruitLot`: add `lienSaleGuard` and return
  `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool`.
- **PG-14 (Low):** the sale refusal omits `enablingTool`.

## Regressions

- Positive (not run): an unpledged US No. 1 FRUIT lot sells for exactly its
  book value once; a second sale returns `NO_SUCH_LOT`.
- Negative (not run): pledged lot → `SALE_REQUIRES_LIEN_RELEASE`, cash and
  inventory unchanged; sample lot → `QUALITY_REFUSED`; caller price arg ignored;
  after the fix, a pledged sample lot donated without release is refused.
