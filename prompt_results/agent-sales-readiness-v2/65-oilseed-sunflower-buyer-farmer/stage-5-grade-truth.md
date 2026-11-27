# Stage 5 — Grade truth

Intent: the oilseed lot's stored grade must price the sale with no ornamental flower grade leaking into the oil quote (`lat.md/enterprise-economics#Chains and sale paths`, `lat.md/crops#Crops and soil#Crop quality and rotation memory`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below.

**Source symbols inspected:** `effectiveGradeForLot` (`engine/drying.ts:803-829`; caller `markets.ts:742`), `settledLotPriceCents` grade read (`engine/market-sale-paths.ts:208-218`), direct effective grade (`tools/registry/market-channels.ts:659,936-938`), `GRADE_DISCOUNTS` (`engine/grade-discounts.ts:21-65`), `channelAcceptsGrade` (`engine/direct-channels.ts:63-73`).

- `settledLotPriceCents` reads grade from the lot (`market-channels.ts:933-944` passes `directEffectiveGrade`; `markets.ts:742,763-780` passes `effectiveGradeForLot(lot)`). A caller grade argument is ignored (`market-channels.ts:691-696`).
- `GRADE_DISCOUNTS` contains grain/oilseed-relevant keys (`US No. 1`, `US No. 2`, `sample`, etc.) and florist keys; a `florist_*` grade on an oilseed lot would receive that rate, but no oil channel accepts an ornamental lot (`market-channels.ts:516-535`), so ornamental grade cannot enter the oil quote through a live route.
- `channelAcceptsGrade` defaults to rejecting only `cull` for channels with no accepted-grade list (`direct-channels.ts:63-73`); oilseed grades are otherwise governed by the lot's persisted grade.

**Verdict:** `works` — grade comes from the lot and ornamental lots cannot reach oil outlets.

**Findings:** none functional.
