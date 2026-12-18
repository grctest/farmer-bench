# Stage 5 — Settlement

Question: does `identityPreservedSettlementCents` post the programme premium to cash or a
receivable?

## What works

- **source-verified** The premium settles to cash, not a receivable:
  `markets-specialty.ts#postSpecialtySettlement` (`:1741-1904`) posts a balanced
  `cash` debit / `crop_sales` credit through `postLedgerEntry` and rewrites
  `finance.cashCents` from the ledger (`:1787-1808`). The tool returns `payableCents`.
- **source-verified** `identityPreservedSettlementCents`
  (`specialty-contracts.ts:356-375`) has one live caller:
  `markets-specialty.ts#settle_specialty_contract` (`:1375-1380`). It pays
  `round(quantity × commodityPrice) + ipPremiumCents(quantity, premium)` when the spec
  passed, and `round(quantity × failedLotPriceCents(commodityPrice))` when it did not.
- **source-verified** The premium is capped by `MAX_IP_PREMIUM_CENTS_PER_BU` (500,
  `market-sale-paths.ts:723`) and converted on the catalog weight basis for pounds-
  denominated oilseed lots (`markets-specialty.ts:1348-1359`).
- **source-verified** Settlement consumes the lot quantity (`consumeInventoryQuantity`,
  `:1601-1606`) so a retry cannot pay twice from the same lot.
- **source-verified** Certification premiums are resolved through the shared
  `resolveCertificationSale` before posting (`postSpecialtySettlement`, `:1760-1779`).
- **source-verified** Caller price marks are ignored; the engine `settledLotPriceCents`
  quote is the base (`:1266-1318`, echoed at `:1319-1321`).

## What is broken or missing for an agent

- **source-verified (High)** The premium is scaled per *lot unit*, not per bushel, for every
  pounds-denominated lot except oilseeds. `ipPremiumCentsPerBu` divides by
  `oilseedLbPerBushel` only when `isOilseedWeightLot(lot)` holds
  (`markets-specialty.ts:1348-1359`; `crop-quality.ts#isOilseedWeightLot` `:2621-2626`
  requires `handling_class === 'oilseed'`). Dry bean is `handling_class: grain` at 60 lb/bu
  (`catalog/data/grain-handling.json`), so a `food_grade_dry_bean` settlement pays its
  published 90¢/bu premium as 90¢/lb - about 60× the intended premium per bushel - on top of
  the per-pound market quote.
- **source-verified (Medium)** The 500¢ cap is silent: `premium_alfalfa` publishes 800
  (`specialty-contracts.ts:982`) and the signed contract stores 800 (`:503`), but the
  settlement pays at most 500 (`markets-specialty.ts:1354-1358`) with no cap flag in the
  result.
- **source-verified (Medium)** Shortfall is computed per settlement call against the full
  `committedQuantity` (`:1390-1397`), not cumulatively across deliveries, so splitting one
  commitment over two calls can charge the shortfall twice; and `settledLotIds` marks a lot
  settled after a *partial* sale (`:1871-1890`, checked at `:1032-1038`), so a second partial
  delivery from the same lot is refused with `ALREADY_SETTLED`.
- **source-verified (Low)** The malting branch posts `maltingSettlementCents` but returns
  `settlementCents: amount` (the commodity amount) in its data (`:1549-1582`, field at
  `:1562`), so the disclosed settlement can differ from `payableCents`.
- **source-verified (Low)** The documented failed-lot fallback is unreachable in the tool:
  a lot that fails identity is refused before `identityPreservedSettlementCents` runs
  (`markets-specialty.ts:1159-1227`), except the canola feed diversion which calls
  `failedLotPriceCents` directly (`:1163-1212`). `identityPreservedSettlementCents`'s
  `passedSpec: false` branch has no live caller.

## Fix

1. Normalize `quantity` to bushels (or to the programme's declared unit) before calling
   `identityPreservedSettlementCents`, using the lot's catalog test weight for every
   grain-class pounds lot, not only oilseeds (`markets-specialty.ts:1348-1359`).
2. Publish the uncapped premium and a `premiumCapped: true` flag when
   `MAX_IP_PREMIUM_CENTS_PER_BU` binds (`:1354-1358`).
3. Track delivered quantity per contract and compute shortfall from
   `committedQuantity − cumulativeDelivered`, and key `settledLotIds` on fully depleted lots
   only (`:1390-1397`, `:1871-1890`).
4. Report the posted `maltingSettlementCents` as `settlementCents` in the malting branch
   (`:1562`).
5. Either route failed identity lots through the documented downgrade price or delete the
   unreachable branch and document the refusal.

Evidence: **source-verified**; no full-year settlement probe was run (operator constraint).
