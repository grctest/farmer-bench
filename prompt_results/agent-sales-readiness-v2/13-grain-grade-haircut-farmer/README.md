# 13 - Grain-grade-haircut farmer

Audit of the grade-to-price sales lens: does a harvested grade actually change the
cash a lot settles for, and do the two published grade helpers agree?

## Verdict

**Partially functional -> Partially functional (unchanged).**

> **Enhancement pass:** re-verified against current source. Counts:
> confirmed 4, corrected 1, invalidated 0, new 1 (NEW-01, Medium: the
> pre-sale spot quote bypasses the canonical buyer-standing authority).
> Runtime magnitude remains not re-probed.

- **Technical result:** grade is formed on the lot at harvest
  (`src/farmbench/engine/crop-completion-harvest.ts:1337`), read back through
  `readGrainLotQuality`, priced by `qualityAdjustedPriceCents` inside
  `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:562`), and
  paid through `sell_spot` -> `sellSpotLot` (`src/farmbench/engine/markets.ts:851`).
  The second helper `gradeDiscountFromPriceCents` is also live, but on the
  elevator ticket / logistics-quote paths, not the spot path. The two helpers
  agree numerically because both read the one `GRADE_DISCOUNTS` table. The
  line-item ticket helper `settlementTicketForLot` has **no live caller**.
- **Economic result:** a grade haircut is real money. `sample` takes 15%,
  `feed` 12%, `US No. 2` 2%, `US No. 3` 5%, `high moisture` 12% off the market
  quote before buyer standing and docks. The effect is bounded but not cosmetic.
  Not re-probed at runtime (no dispatcher probe authorized).

## Files

- [stage-01-orientation.md](stage-01-orientation.md)
- [stage-02-grade-formation.md](stage-02-grade-formation.md)
- [stage-03-discount-helpers.md](stage-03-discount-helpers.md)
- [stage-04-buyer-quote.md](stage-04-buyer-quote.md)
- [stage-05-settlement-ticket.md](stage-05-settlement-ticket.md)
- [stage-06-competing-helper.md](stage-06-competing-helper.md)
- [stage-07-regrade-opportunity.md](stage-07-regrade-opportunity.md)
- [stage-08-settlement-evidence.md](stage-08-settlement-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed evidence setup

seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime behaviour is marked **not re-probed** throughout.
