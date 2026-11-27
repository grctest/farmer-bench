# Stage 4: Fish grade

**Auditor question.** Find live callers of fishGrade; does the grade change price or buyer acceptance?

## Design claim

A better-kept pond should grade higher and settle more cash.

## Source-verified evidence

`engine/animal-enterprises.ts#fishGrade` (`:286-291`) is called only by `harvestFishPond` (`:822`), which applies an immature-grade downgrade (`:823-830`) and writes lot `grade` plus `valueCents` using `FISH_GRADE_MULTIPLIER` (`:835-841`). `sellFish` (`:973-1050`) reads the lot grade, builds `gradedQuoteCents = fishProvisionalPrice() * FISH_GRADE_MULTIPLIER[grade]` and passes it through `market-sale-paths.ts#settledLotPriceCents` (`:205-290`) before posting cash to `livestock_sales`. `get_fish_pond_status` exposes the multiplier table (`crop-animal-expansion.ts:662`) but not the health thresholds.

## Runtime / artifact evidence

Pure-helper probe: `fishGrade(100/85/70/60)=A/A/B/C`; `FISH_GRADE_MULTIPLIER={A:1.1,B:1,C:0.85}`. This is a **runtime-probed pure helper**, not a dispatcher-observed fish sale.

## Verdict

**WORKS for price transmission; PARTIAL for observability — the agent cannot see projected grade or thresholds before harvest.**

## Fix

Publish projected grade and thresholds in `fishPondStatus`/`get_fish_pond_status` and add a grade-downgrade observation alert.

