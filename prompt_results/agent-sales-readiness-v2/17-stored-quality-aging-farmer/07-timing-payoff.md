# Stage 7 - Timing payoff: early sale vs late-aged sale vs dried-late sale

**Question:** under seed 1, compare early sale, late-aged sale and dried-late sale; are the cash gaps real?

**Caveat:** a full 365-day `--seed 1` season was not executed (operator compute constraint). The numbers below are deterministic helper probes with a fixed market price of 500 c/bu, 1,000 bu, book 500 c/bu, so they isolate the grade/quantity mechanics; the seeded dispatcher probe in [08-settlement-and-evidence.md](./08-settlement-and-evidence.md) confirms the settlement leg. The seed only changes market prices and weather, not the ladder thresholds.

## Case A - binned grain without a storability record (market ladder owns aging)

| Sale day | Grade (sensitive corn) | Payable c/bu | Cash |
| --- | --- | --- | --- |
| 0 | US No. 1 | 500 | 500,000 |
| 61 | US No. 2 | 490 | ~489,800 |
| 91 | US No. 3 | 475 | ~474,700 |
| 181 | sample | 425 | ~424,425 |

Drying at day 61 (manual `dry_batch`) keeps US No. 2, restarts the clock and stops further downgrade; it does **not** restore US No. 1 (probe: `grainGradeAfterDrying('US No. 2', 12)` -> `US No. 2`).

## Case B - grain carrying a storability record (the agronomy sweep owns aging)

| Path | Grade | Quantity | Payable c/bu | Cash |
| --- | --- | --- | --- | --- |
| Sell at day 61 | US No. 2 | 774 | 490 | 379,260 |
| Dry at day 61, then sell | US No. 2 | 765 | 490 | 374,850 (before ~6,192 drying cost) |
| Hold to day 91 | US No. 3 | ~681 | 475 | ~323,475 |

The 55,785 c gap between selling at day 61 and holding to day 91 is real, but it is driven mostly by the saturated 12%/month quantity loss (F1), not by a calibrated storability signal. Drying at day 61 is slightly worse than selling immediately because the grade cannot recover, and it costs fuel/fee.

## Case C - wet harvest, drying immediately vs late

| Path | Grade | Payable c/bu |
| --- | --- | --- |
| Harvest at 16% (`high moisture`) | high moisture | 440 |
| Dry immediately to 15% | US No. 2 | 490 |
| Dry immediately to 12% with a safe band | US No. 1 | 500 |
| Wait 40 d, then dry (with storability record) | US No. 2 after dry, quantity already ~12% lower | 490 on fewer bushels |

Drying early is the only path that captures the full recovery; waiting burns quantity that drying cannot restore.

## What is broken

- **No planning readout.** The agent cannot compute any of the tables above in-game: no stored days, no projected grade, no days-to-next-grade (F5). The timing decision is made blind.
- **Recovery is one-way (F3).** The "dried-late" column never beats the "early sale" column; drying after the first ladder step is a cost, not a recovery.
- **Night drying is self-defeating (F2).** If the agent leaves the job to the Night dryer, the same Night's sweep re-applies the pre-drying elapsed days (774 -> 590 bu in the probe), so the "dried-late" outcome can be worse than doing nothing.
- **The quantity loss is not storability-calibrated (F1).** Every lot loses 12%/month, so the timing payoff is dominated by a constant rather than by the crop's actual keeping quality.

## How to fix

1. Publish the projection (F5) so the agent can compare `projectedGrade30d` and the expected cash at `sell_spot` against the current quote.
2. Fix the storability loss curve (F1) so holding a high-storability lot is a real option and holding a low-storability lot is a real penalty.
3. Fix the Night-dry clock (F2) and either add grade recovery after drying (F3) or state the one-way ladder in the tool description.

**Evidence:** [src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays](../../../src/farmbench/engine/crop-quality.ts), [src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying](../../../src/farmbench/engine/crop-quality.ts), [src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality](../../../src/farmbench/engine/crop-quality.ts), [src/farmbench/engine/market-system.ts#ageStoredGrainGradesNight](../../../src/farmbench/engine/market-system.ts), [src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS](../../../src/farmbench/engine/grade-discounts.ts), [src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents](../../../src/farmbench/engine/market-sale-paths.ts). Docs: `lat.md/events-markets.md#Markets and prices` publishes the seasonal factors (4% pre-harvest premium, 10% harvest discount) that can offset grade decay; a full seed-1 year is the right way to weigh them.
