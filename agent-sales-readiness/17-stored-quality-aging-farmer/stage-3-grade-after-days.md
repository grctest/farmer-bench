# Stage 3 — Grade after days

The suspected seam claimed `grainGradeAfterStorageDays` might compute a grade that never reaches the sale. Source tracing disproves the "never reaches the sale" part for lots that use it: it has one live production caller inside `advanceStoredCropQuality`, and the regraded value is written onto `lot.grade`, which settlement reads. The real defect is that ordinary grain does not use this helper at all — it uses `grainGradeAfterAging`, a faster, undocumented ladder that collapses grade within a few nights and makes the "choose the sale day" payoff nearly meaningless.

## What works

- `grainGradeAfterStorageDays` (`src/farmbench/engine/crop-quality.ts:809-828`) is live: its sole production caller is `advanceStoredCropQuality` at `:445`, which writes the return value into `Lot.grade` at `:450`; `settledLotPriceCents` later reads `lot.grade` (`market-sale-paths.ts:112-122`), so for the specialty/forage lots that carry `storageQuality` the regrade genuinely reaches the price engine.
- The helper's thresholds are deterministic and bounded: US No.1 → US No.2 at 60 days, → US No.3 at 120, → sample at 240; US No.2 → US No.3 at 120, → sample at 240; US No.3 → sample at 180 (`:817-827`). Non-number grades (e.g. `artisan`, `malting`) are left untouched, preserving IP/contract designations.
- Root-weight lots use the dedicated `regradedRootGrade` path (`crop-quality.ts:439-445`, `application-constraints.ts:1370-1386`), which steps the grade only at 10%/20% cumulative loss — a gentler, catalog-anchored curve. [[lat.md/crops#Crop quality and rotation memory]]
- The regrade is not a no-op on value: `advanceStoredCropQuality` simultaneously scales `valueCents` and `quantity` by `keep` (`:437-449`), so total book value shrinks and NAV falls even before the grade-discount effect at settlement.

## What is broken or missing for an AI agent

- **Ordinary grain uses a different, uncalibrated ladder.** `grainGradeAfterAging` (`markets.ts:541-559`) walks `US No.1→US No.2→US No.3→feed` with `steps = Math.floor(cumulative*10 + nightly*1000)`. The market shrink feeds `nightly = (lot.quantity - quantity)/lot.quantity` (`:285-289`) where the loss is `openAirExposureLossBu(quantity, days=1, rate=0.001, prepMultiplier)` (`market-system.ts:231-238`, `drying.ts:163-198`), i.e. `nightly ≈ 0.001` → `nightly*1000 ≈ 1`. A stored grain lot therefore drops one grade step per night and bottoms out at `feed` in about three nights, regardless of storability or the 60/120/240-day curve the docs imply.
- **No way to predict the regrade.** Neither `grainGradeAfterStorageDays` nor `grainGradeAfterAging` is published as a read tool; the agent cannot compute "expected degradation" (Stage 1) and cannot reconcile why a lot fell from US No.1 to feed in three days.
- **Two curves produce different cash effects.** `GRADE_DISCOUNTS` (`market-sale-paths.ts:22-37`) prices US No.2 at 2%, US No.3 at 5%, `feed` at 12%; a lot regraded by the slow curve loses at most ~5% within a season, while the fast curve reaches the 12% `feed` haircut almost immediately. The strategy's ROI depends entirely on which hidden path a lot takes.

## How to fix

- Calibrate `grainGradeAfterAging`: replace `floor(cumulative*10 + nightly*1000)` with a storage-days-and-storability curve consistent with `grainGradeAfterStorageDays` (e.g. increment steps from cumulative loss thresholds 0.05/0.15/0.30, not per-night 0.1% shrink), so a grain lot takes weeks/months — not nights — to downgrade. Add a fixed-seed test that a stored corn lot keeps US No.1/US No.2 for at least 30 nights.
- Expose one grade-outcome tool that names the applicable curve and returns `currentGrade`, `storedDays`, `nextGradeAtDays` and the current grade-discount cents.
- Add a `@lat` code reference from `market-system.ts#grainGradeAfterAging` into `[[lat.md/crops#Crop quality and rotation memory]]` so the grain path is documented rather than shadowed by the specialty helper.

## Evidence

Source-verified: `crop-quality.ts:809-828,445,450,439-445,437-449`; `market-sale-paths.ts:22-37,112-122`; `application-constraints.ts:1370-1386`; `markets.ts:541-559,285-289`; `market-system.ts:231-238`; `drying.ts:163-198`; `crop-completion.ts:1077-1159`. Probe: no graded grain lot existed on seed 1 at day 1, so the multi-night downgrade could not be reproduced in the single available probe; see folder README.
