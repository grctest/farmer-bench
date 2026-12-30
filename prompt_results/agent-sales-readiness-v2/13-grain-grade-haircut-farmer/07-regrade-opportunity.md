# 07 — Regrade opportunity

## What the persona needs

Can the agent improve a grain lot's grade before sale, and does that improvement actually raise the realized price?

## Docs intent

- [[crop-operations#Crop operations#Hauling and storage]]: `dry_batch`/`planDryerBatch` dry grain to the safe band.
- [[crops#Crops and soil#Crop quality and rotation memory]]: `advanceStoredCropQuality` ages stored lots in place.
- [[enterprise-economics#Chains and sale paths]]: `settledLotPriceCents` uses the grade-adjusted quote so a better grade should lift payable cash.

## Source trace

- `manage_storage` (`action: 'dry_batch'`) in [storage.ts:2593](/workspace/farmer-bench/src/farmbench/tools/registry/storage.ts:2593) → `dryGrainLot` (drying.ts) → `grainGradeAfterDrying` ([crop-quality.ts:2996](/workspace/farmer-bench/src/farmbench/engine/crop-quality.ts:2996)) → lot `grade` rewrite at [storage.ts:1408](/workspace/farmer-bench/src/farmbench/tools/registry/storage.ts:1408).
- `grainGradeAfterDrying` returns `US No. 1` when the optional `safeMoistureMaxPct` is supplied and moisture is inside it; otherwise `<=15%` → `US No. 2`, `<=18%` → `US No. 3`.
- Storage aging: `advanceStoredCropQuality` ([crop-quality.ts:1319](/workspace/farmer-bench/src/farmbench/engine/crop-quality.ts:1319)) → `grainGradeAfterStorageDays` (60 days → US No. 2, 120 → US No. 3, 240 → sample).

## Fixed-seed runtime evidence (`--seed 1`)

Probe `bun /tmp/grade-probe.ts regrade` on a 1,000 bu corn lot at 17.5% moisture, grade `high moisture`:

- Before drying: spot quote 405c; `sell_spot` paid 405c, revenue 376,331c (966.25 paid bu after 3.375% scale shrink, 15,000c drying fee).
- `manage_storage dry_batch {lotId, targetMoisturePct:14}` → `OK`, batch `DRY-BATCH-L-R2-0-1-0-17.5-14`, output 959 bu, grade **US No. 2**, moisture 14%.
- After drying: spot quote 451c; `sell_spot` paid 451c, revenue 432,509c.
- **Price gain: +46c/bu; revenue gain: +56,178c.**
- Probe `DRY_CASH`: cash delta for the dry batch = **-41,775c** (`costCents 6,000` + `fuelCostCents 35,775`). Net gain vs. selling wet without drying ≈ **+14,403c** on this lot.
- Probe `short-year`: stored US No. 1 corn aged to US No. 2 at 60 days and US No. 3 at 120 days, so holding without drying costs price.
- Note: `high moisture` direct sale already pays the 12% grade haircut *and* the elevator drying fee/scale shrink; drying first removes the grade haircut but pays explicit drying/fuel cost. The net advantage depends on the quote/fuel price, so the agent needs the ticket to show both.

## What works

- `dry_batch` is exposed, has capacity/fuel costs, rewrites grade and the later `sell_spot` realizes the higher quote.
- Storage aging also changes grade and therefore the realizable quote.

## What is broken or missing for an agent

1. **Corn dried to 14% only reaches US No. 2 (Medium).** The `grainGradeAfterDrying` docstring says a lot dried inside the crop's safe band reaches US No. 1, but [storage.ts:1408-1412](/workspace/farmer-bench/src/farmbench/tools/registry/storage.ts:1408) passes `safeMoistureMaxPct` only for sorghum. The probe confirms corn at 14% (inside the safe band) lands at US No. 2 (451c) rather than US No. 1 (460c).
2. **`sell_spot` double-counts moisture on wet lots (Low).** The 17.5% probe paid both a 12% `high moisture` haircut and an elevator drying fee + shrink. The quote does not disclose that drying first would avoid the grade haircut.
3. **Postharvest grading lines are produce-only (`processHarvestLot`), not a grain regrade path.** The only grain regrade lever is `dry_batch`; there is no grain `grade` test/cleaning action.

## Fixes

- In [storage.ts:1408](/workspace/farmer-bench/src/farmbench/tools/registry/storage.ts:1408), pass the crop's `safeMaxPct` for every grain/oilseed crop (or resolve it inside `grainGradeAfterDrying` from the crop id).
- In `markets-tool-sell-spot.ts`, when the lot is a high-moisture elevator lot and the elevator applies drying, either regrade to the post-dry grade or state the grade/shrink/drying triple in the response so the agent can compare with `dry_batch`.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **regrade is live and changes realized price; the grade outcome is narrower than documented and the wet-sale penalty is stacked.**

