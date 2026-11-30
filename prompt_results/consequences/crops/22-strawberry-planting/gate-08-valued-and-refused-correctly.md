# Gate 8 — Valued and refused correctly (strawberry)

Provisional lots sell only at haircut book value with the same grade/lien truth; no caller removes the haircut, but refusal and disposal coverage is thin.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `sell_perennial_fruit` settles `FRUIT-<fieldId>-<year>` lots at recorded book value | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` |
| Registration/availability predicate | `NO_SUCH_LOT` for non-perennial/unknown/empty lots; `isPerennialCropId` pins product identity | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`, `#isPerennialCropId` |
| Handler | `revenueCents = lot.valueCents` (haircut already applied at harvest); unit price derived, never caller-supplied | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` |
| Engine mutation | Haircut `max(1, round(unhaircut x (1 - pct/100)))` with pct from `SOURCE_REGISTER` tolerance via `findSource`, fallback 50 | `src/farmbench/engine/perennial-blocks.ts#fastBearingProvisionalHaircutPct`, `#FAST_BEARING_PERENNIAL_PROVISIONAL` |
| Scheduler/Night caller | No scheduler path alters lot value; tags ride the persisted lot across rollover | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` |
| Persisted state | Lot carries `provisional`, `provisionalConstantId`, `provisionalHaircutPct`, `provisionalUnhaircutValueCents` end to end | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` |
| Observation/alert | Provisional disclosure in `get_perennial_profiles`, harvest data and sale data | `src/farmbench/engine/perennial-blocks.ts#FAST_BEARING_PERENNIAL_PROVISIONAL` |
| Recovery action | None — value cannot be recovered upward; only removal at worn resale exists | `src/farmbench/engine/perennial-blocks.ts#removeBlock` |
| Buyer/disposal gate | `lienSaleGuard` -> `SALE_REQUIRES_LIEN_RELEASE`; `INVALID_SALE` on non-positive revenue. MISSING — no grade refusal, no cold-chain downgrade, no disposal path | `src/farmbench/engine/lender.ts#lienSaleGuard` |
| Ledger/NAV settlement | One cash-debit/crop_sales-credit line; lot fully consumed via `consumeInventoryQuantity` | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` |

MISSING — unhaircut demand: no caller can reclaim it (good — the haircut is enforced),
but there is also no lawful refusal/disposal outlet for a `sample`-grade lot, and held
fruit never spoils, so `sample` fruit always realizes full book value (gaps F-C3/F-C4).

Verdict: **Partially functional**

Evidence class: source-verified
