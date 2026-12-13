# Gate 8 — Valued and refused correctly

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `sell_spot_lot`/channel settlement, `buildSettlementTicket`, grading |
| Buyer/disposal gate | `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts`): `basePriceCentsPerUnit === null` → `priceCentsPerUnit: 0`, `settledValueCentsPerUnit: null`, `unsellableCropRefusal(...)`, refused disposal |
| Catalog guard | `cover_mix.base_price` is `null` in `src/farmbench/catalog/data/crops/cover_mix.json`; `isCatalogCropId` admits the id but no outlet quotes it |
| Grade path | `GRADE_DISCOUNTS` (`src/farmbench/engine/grade-discounts.ts`) cannot mint value from a zero market price; grade adjustment multiplies the market price |
| Settlement ticket | `buildSettlementTicket` (`src/farmbench/engine/elevator.ts`) is driven by a quote; no cover quote exists |
| Valuation/refusal | The only payable economics are `soilServiceCreditCents` (5,000¢/ac once per field-year) and follower N/quality/weed effects |
| Exact source symbol | `settledLotPriceCents`, `unsellableCropRefusal`, `soilServiceCreditCents` |
| Evidence class | source-verified |

No fallback factor, caller label, donation or insurance path was found that can turn a cover-mix lot into cash. The absence of a sale is correct by design.
