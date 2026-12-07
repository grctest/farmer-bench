# Stage 7 — Timing payoff

Question: under a fixed seed, do early sale, late-aged sale and dried-late sale produce real
cash gaps?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Early vs late sale price | `grainGradeAfterStorageDays` ladder + `spotQuoteForLot` grade discounts | A US No.1 lot is US No.2 at 60 stored days and US No.3 at 120 (280ms 2792-2800). | source-derived |
| Dried-late recovery | `grainGradeAfterDrying` | Only improves `high moisture`; a late-aged `US No.3` is not restored by drying. | source-derived |
| Cash gap | `GRADE_DISCOUNTS` via `market-sale-paths` | Lower grade → lower payable quote. | source-derived |
| Actual numeric gap | none | No harness run was authorized. | not re-probed |

## Source-derived analysis

The ladder is monotone in stored days, so for a lot that actually carries a storage clock, late
sale cannot beat early sale on grade alone (price may still move with the market). Drying is a
one-way recovery: it lifts a `high moisture` lot but cannot undo age downgrades, so
"dried-late" is not better than "dried-early" on the grade channel. The timing edge the prompt
hopes for is therefore bounded: the profitable play is dry early, then sell; holding dry grain
long is a pure grade loss.

Exact cash gaps for seed 1 were not computed because the dispatcher was not run.

## Verdict: Not verifiable

Direction is provable from source; magnitudes are not.
