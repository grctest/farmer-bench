# Stage 3 - Report schedule

Question: does `MARKET_REPORTS` define exactly four fixed report days with bounded bands?

## Verdict

Fully functional. Exactly four reports are declared, each with a fixed day, affected crops and a positive band in basis points.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Report table | `market-rhythm.ts#MARKET_REPORTS` (21-36) | source-verified | Pass |
| Count | Four entries | source-verified | Pass |
| Days | planting intentions 90; crop progress 190; livestock on feed 210; supply/demand 250 | source-verified | Pass |
| Bands | 90 / 120 / 140 / 180 bps | source-printed from source | Pass |
| Crops | corn/soybean; corn/soybean; cattle/hog; corn/soybean/wheat | source-verified | Pass |
| Day validity | Each day is 1..365; market profiles exist for every named crop (`DEFAULT_PRICE_PROFILES`) | source-verified | Pass |
| Sorted order | The array is 90,190,250,210 - not sorted by day | source-verified | Cosmetic (RD-04) |

## Trace

`MARKET_REPORTS` is the single schedule authority: the calendar tool prints it, `advanceMarketRhythmNight` filters it by exact clock day and unapplied year key, and `marketRhythmAlerts` windows it to seven days ahead. Every named crop has a price profile, so a report can always move a quote. The array is declared in id order rather than day order, which does not affect any consumer (they filter or sort), but it is a trap for a future caller that indexes it positionally.

## Findings

- **RD-04 (Low)** - uncalibrated bands and unsorted schedule. See [findings-and-fixes.md](./findings-and-fixes.md#rd-04).
