# Stage 6 — Caller-proof pricing at every outlet

## Question

Do `finishedGoodPriceCentsPerKg`, `settledLotPriceCents`, `GRADE_DISCOUNTS` and
`buildSettlementTicket` compute price from persisted grade and line state, is there no
caller price argument at `sell_direct`/`sell_product` and every florist outlet, does
florist_a earn more than b/c, and can cull not be sold as a flower grade?

## Evidence matrix

| Gate | Tool / source symbol | Evidence class | Result |
|---|---|---|---|
| Grade haircuts | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (re-exported at `market-sale-paths.ts:408`) | source-verified | `florist_a 0`, `florist_b 0.08`, `florist_c 0.22`, `cull 0.65`; strictly ordered |
| Finished-good price | `value-added-processing.ts#finishedGoodPriceCentsPerKg` (`:211`) | source-verified | `processed_<kind>` → profile `salePriceCentsPerKg`; undefined for unknown; never caller-supplied |
| Settlement price | `market-sale-paths.ts#settledLotPriceCents` (`:645`) | source-verified | `qualityAdjustedPriceCents(marketPrice, grade)` with the persisted grade; `bookValueIsCostBasisOnly` prevents a cost cap on finished/graded goods |
| Direct outlet grade | `market-channels.ts#directSaleEffectiveGrade` (`:177`) | source-verified | flower → `persistedFlowerSaleGrade`; a failed cooler holding forces `cull`; a caller `grade` never enters |
| Finished-good grade | `market-channels.ts#finishedGoodSaleGrade` (`:157`) | source-verified | flower good → `persistedFlowerSaleGrade`, else lot grade |
| Cull bar | `market-channels.ts` `gradeAccepted` (`:700`) | source-verified | `cull` rejected at `florist_direct`; accepted only at `flower_cull`; refused sale routes to paid disposal |
| Price args in schema | `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (`:1602`) | source-verified | `REJECTED_PRICE_ARG_KEYS` (`price`, `priceCents`, `priceCentsPerKg`, `valueCents`, …) filtered out of `sell_direct`/`sell_product` provider schemas |
| Price args at runtime | `sell_direct` / `sell_product` handlers | source-verified | any supplied price/grade key is echoed as `ignoredArgs` and never applied |
| `sell_product` finished price | `tools/registry/markets.ts#sellFinishedGoodLot` (`:170`) | source-verified | register price, grade-adjusted (`qualityAdjustedPriceCents`) for a flower good; caller price ignored |
| Florist demand settle | `flower-enterprise.ts#settleFloristDemand` (`:478`) | source-verified | prices from the persisted grade + channel; `settledLotPriceCents` shared |
| Buyer standing | `directSalePriceCents` / `getBuyerStanding` | source-verified | standing scales the channel premium within a bounded band (`clampStanding`, `reputationPriceMultiplier`) |

## Trace

- `sell_direct` resolves the lot → `gradeOf(lot)` → `gradeAccepted` → channel price →
  `settledLotPriceCents` with `grade: directEffectiveGrade`. Price is fully state-derived.
- `sell_product` on `processed_bouquet` → `sellFinishedGoodLot` → register price
  `4,200¢/kg` → `qualityAdjustedPriceCents(register, persistedFlowerSaleGrade)`.
- Caller supplied `priceCents`/`priceCentsPerKg`/`grade` are ignored and reported; the
  provider schema does not even admit them.

## Status

- **Outcome: fully functional (source-verified)** — pricing is caller-proof, grades are
  strictly ordered, cull is barred from premium outlets and disposed through a costed path.
- Evidence class: `source-verified` + `committed-artifact`
  (`tests/unit/engine/enh-bouquet-grade.test.ts`); runtime unprobed.

