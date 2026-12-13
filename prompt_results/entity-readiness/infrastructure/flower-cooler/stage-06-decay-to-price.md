# Stage 6 — Decay to price

**Result: Functional.** The persisted, decayed flower grade is what the florist outlets price; no caller can override grade or price.

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Persisted sale grade | `persistedFlowerSaleGrade(lot)` prefers the stamped lot grade, then the persisted flower-quality grade, and floors to `cull` | `src/farmbench/engine/flower-quality.ts:232-255`; `src/farmbench/engine/flower-enterprise.ts:509` | source-verified |
| Failed holding maps to cull | `flowerLotHoldingFailed(state, lot) ? 'cull' : persistedFlowerSaleGrade(lot)` | `src/farmbench/engine/flower-enterprise.ts:505-512` | source-verified |
| Grade discounts | the canonical flower grade table prices `florist_a/b/c/cull` | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (per `lat.md/flowers.md#Quality, storage, and postharvest`) | source-verified |
| Settlement path | `settledLotPriceCents` is the single payable price; the florist/direct channels resolve capacity, accepted grades, lot unit and price unit | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/tools/registry/market-channels.ts:735-800` | source-verified |
| Channel grade gate | a lot whose grade is not accepted by the channel returns `UNACCEPTED_GRADE` (cull cannot pass as florist_a) | `src/farmbench/tools/registry/market-channels.ts:750-785` | source-verified |
| Sale requires a serviceable cooler | a flower lot is refused with `COOLING_REQUIRED` when the cooler is not serviceable | `src/farmbench/tools/registry/market-channels.ts:761-776` | source-verified |
| Caller cannot override | caller price/grade aliases are ignored and echoed on the sale path | `src/farmbench/tools/registry/market-channels.ts`; `lat.md/marketing-channels.md#Unit-aware crop sale routing` | source-verified |

## Trace

Night decay writes grade and value down → `sell_product`/florist channel reads the persisted grade → grade table haircut → `settledLotPriceCents` → cash. A cull-grade lot is accepted only by the cull channel, and a held lot needs a serviceable cooler before any outlet settles it. The colder, longer-held lot therefore earns a measurably higher price than the warm-held one, with no caller-supplied grade or price.
