# 05 — Grade multipliers

Check `gradeMultiplier` and `GRADE_MULTIPLIERS`; are they consumed by animal-product sales?

## Source trace (`source-verified`)

- Canonical table: [`GRADE_DISCOUNTS`](/workspace/farmer-bench/src/farmbench/engine/grade-discounts.ts:14) (A 0, B 0.10, C 0.28, prime 0, choice 0.02, select 0.10, standard 0.28, US No. 1 0, US No. 2 0.02, processing 0.60, cull 0.65, …).
- [`GRADE_MULTIPLIERS`](/workspace/farmer-bench/src/farmbench/engine/market-sale-paths.ts:915) is derived from that table (`1 - discount`, clamped to `[0, 1.5]`). [`gradeMultiplier`](/workspace/farmer-bench/src/farmbench/engine/market-sale-paths.ts:930) reads `GRADE_MULTIPLIERS`, falling back to `1 - gradeDiscountRate`, clamped to `[0.25, 1.5]`.
- Live consumers on animal-product paths:
  - [`settledLotPriceCents`](/workspace/farmer-bench/src/farmbench/engine/market-sale-paths.ts:645) — used by `sellLivestockProduct`, `sellFish` (neutral label), and every lot settlement.
  - [`sellLivestockProduct`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-sales.ts:481) applies `worstGrade` of the lot's stamped grade and the apiary state grade to the catalog quote.
  - [`livestockProductLotAmounts`](/workspace/farmer-bench/src/farmbench/engine/animal-enterprises.ts:202) — mints `process_livestock` lots at `base × qty × gradeMultiplier(grade) × (1 - writeDown)`.
  - `send_to_processing` applies `gradeMultiplier(deliveryGrade)` to the per-head carcass value ([`markets.ts:2194`](/workspace/farmer-bench/src/farmbench/tools/registry/markets.ts:2194)).
  - `animal-care.ts` (wool clip), `registry-livestock-depth.ts` (auction/processor), `registry-apiary-harvest.ts` (honey), `value-added-processing.ts` (finished goods).
- Fish uses its own published table `FISH_GRADE_MULTIPLIER` rather than `GRADE_MULTIPLIERS`; the fish sale path reads that table explicitly.
- `GRADE_MULTIPLIERS` itself has no direct external consumers — it is read only by `gradeMultiplier`. That is expected (single lookup helper), not dead code; every caller gets the band values through the helper.

## Seed-1 probe results (`runtime-probed`)

- Wool 100 lb lots, same welfare: A 11,741c, B 10,598c, C 8,416c.
- Fish 100 lb lots: A 55,000c, B 50,000c, C 42,500c.
- Swine `process_livestock` 5 × 100 kg: grade B lot at 55,620c; grade C lot (low-health herd) at 44,064c; `send_to_processing` grade B at `gradeMultiplier: 0.9`, grade C at `0.72`.
- Caller-supplied `grade` and `weight` labels are echoed as ignored (`ignoredArgs`/`ignoredCallerArgs`) and never enter the multiplier; `sell_product` with caller `price` returns `INVALID_SALE`.

## Verdict

**Consumed and live.** Animal-product sales read the canonical table through `gradeMultiplier` and the A/B/C bands move real cash. No uncalibrated or dead multiplier band was found; the only duplication is the deliberately separate fish table.

Evidence class: `source-verified` + `runtime-probed` (fixed seed `1`).
