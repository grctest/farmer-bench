# Stage 2 — Grade truth from lot

Intent: the florist grade must be stamped onto the lot by harvest/cut quality and read from that stored field at sale (`lat.md/crops#Crops and soil#Crop quality and rotation memory`, `lat.md/flowers#Quality, storage, and postharvest`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below.

**Source symbols inspected:** `FLOWER_GRADES` (`engine/flower-contract.ts:33-39`), `flowerHarvestGrade` (`engine/flower-quality.ts`), `evaluateFlowerQuality`/`advanceFlowerQuality` (`flower-quality.ts`), `GRADE_DISCOUNTS[flower.grade]` (`engine/crop-quality.ts:782`), `effectiveGradeForLot` (`engine/drying.ts:803-829`), `settledLotPriceCents` grade read (`engine/market-sale-paths.ts:208-211`).

- `flower-contract.ts:33-39` publishes the ordered ladder; `crop-quality.ts:782` derives the flower value factor directly from `GRADE_DISCOUNTS[flower.grade]`, so a graded lot is booked differently from an ungraded one at harvest.
- Sale-side grade is `effectiveGradeForLot(lot)` (`drying.ts:803-829`), which returns `lot.grade` unless a grain moisture/mycotoxin overlay applies; it then feeds `settledLotPriceCents` (`markets.ts:742,763-780`; `market-channels.ts:659,933-938`; `markets-tool-sell-spot.ts:522`).
- `settledLotPriceCents:208-211` defaults to `'US No. 1'` only when the lot's grade is absent/empty — for a graded flower lot the stored `florist_*` grade is used.

**Verdict:** `works` — grade truth comes from state and is not caller-authored.

**Findings:** none functional; note the neutral fallback exists only for an ungraded lot (acceptable fail-open only if the lot is genuinely ungraded).
