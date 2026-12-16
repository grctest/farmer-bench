# Stage 7 — Timing payoff

**Question:** under `--seed 1`, compare early sale, late-aged sale and dried-late
sale; the cash gaps must be real.

## What the source shows

- **Early sale:** the lot keeps its harvest grade; no storage loss is charged.
- **Late-aged sale:** `advanceStoredCropQuality` and the market grade sweep can downgrade the grade (e.g., US No. 1 → US No. 2 at 60 days → US No. 3 at 120), shrink quantity and record loss; the sale settles the lower grade.
- **Dried-late sale:** `dry_batch` costs fuel plus a commercial fee, restores a moisture-limited grade and restarts the aging clock, and the lot is credited for drying already paid at the elevator.
- All three routes post real cash and are deterministic per seed.
- No committed `--seed 1` artifact compares them; no targeted probe was run here.

## Verdict

**Priced by construction, unverified by artifact.** The gaps are real in the source; F1 can make the late-aged route look worse than intended (double aging) and F2 bounds what drying can recover.

## Evidence

Source-verified: `engine/crop-quality.ts#advanceStoredCropQuality`,
`engine/market-system.ts#ageStoredGrainGradesNight`,
`engine/drying.ts#dryGrainLot`.
