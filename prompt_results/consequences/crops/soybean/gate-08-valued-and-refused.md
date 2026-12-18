# Gate 8 — Valued and refused correctly

**Verdict: Partial.** Soybean sale, donation, collateral, feed diversion and disposal mostly consume one persisted lot truth through `settledLotPriceCents`/`effectiveGradeForLot`, and a caller label cannot upgrade a lot. The identity-preserved soybean premium is the exception: it is gated only by paperwork, not by the lot's persisted quality.

| Trace item | Soybean evidence |
|---|---|
| Public tool/action and schema | `sell_spot`, `settle_elevator`, `settle_specialty_contract`, `sell_direct`, `sell_product` (redirect), donation, collateral pledge, `manage_storage` disposal. |
| Registration and availability predicate | Registered market/storage/community/lender entries; `sell_spot` and specialty tools always available, `sell_product` redirects bushel lots (`market-sale-redirect.ts#cropSaleRedirectFor`). |
| Handler | `markets-tool-sell-spot.ts#sellSpotToolEntries`, `markets-specialty.ts#specialtyMarketToolEntries`, `markets.ts#sellSpotLot`. |
| Engine mutation | Inventory decrement, cash/receivable posting, contract/lot identity stamps. |
| Scheduler/Night caller | `market-system.ts` limit-order/Night settlement; `marketing-contracts.ts#settleDueCollections`. |
| Persisted state | Lot grade/moisture/DON/bruise/splits/FM/refusal reason, `specialtyIdentity`, contract `settledLotIds`. |
| Observation/alert | Saleable-lot quality reasons and settlement preview in the sales slice; refusal codes with enabling tools. |
| Recovery action | Dry, clean, sample the lot, release lien, appeal standing. |
| Buyer/disposal gate | `effectiveGradeForLot` caps grade on refusal/bruise/chilling/mycotoxin; `settledLotPriceCents` applies grade discounts, dock rows, counterparty standing and hard refusals; `elevator.ts#assertLotSaleable` blocks severe moisture; `specialty-contracts.ts#specialtyIdentityGates` gates IP premiums; `refusedLotDisposal` gives the one lawful 2,500¢ disposal. |
| Ledger/NAV settlement | One cash posting per sale; refused lots pay zero at every outlet; collateral pledges at zero for refused lots. |
| Exact source symbol | `market-sale-paths.ts#settledLotPriceCents`, `#lotQualityPricingInputs`, `#saleRefusalFor`, `#CROP_QUALITY_REFUSED_CODE`; `drying.ts#effectiveGradeForLot`; `crop-quality.ts#cropQualityRefusal`; `elevator.ts#assertLotSaleable`; `specialty-contracts.ts#specialtyIdentityGates`, `#identityPreservedSettlementCents`, `#failedLotPriceCents`. |
| Evidence class | source-verified. |

**Why partial.** `cropQualityRefusal` has branches only for `dry_bean` and `barley`; there is no soybean branch, so a soybean lot is never hard-refused for moisture/DON/splits/foreign material through that gate (only the 18% severe-moisture gate at elevator-type outlets). And `specialtyIdentityGates` reads only identity documents (SKU, isolation, cleanout, off-type, refuge, audit) — not grade, moisture, storage loss or mycotoxin risk. A high-oleic/IP soybean lot that heated in a bin to `sample` grade can therefore still be paid the 50¢/bu (`ip_soybean`) or 75¢/bu (`high_oleic_soybean`) premium on top of its discounted commodity price (F2). The malting-barley outlet, by contrast, checks protein, moisture and germination, so the omission is soybean-specific.
