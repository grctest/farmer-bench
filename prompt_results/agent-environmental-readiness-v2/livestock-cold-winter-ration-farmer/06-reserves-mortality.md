# Stage 6 - Reserves and mortality

## What works (source-verified)

- `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` projects days of feed/water cover (infinite sentinel reported as 999), and `#dailyMortality` settles shortage mortality with cause-specific rates, rounded head loss. Both are used by the live reserve/report paths.
- Cold-driven demand raises consume reserves through the intake path, so under-feeding after a cold snap really kills (the feed/winter uplift + water freeze + condition drift chain).
- `reserveQualityReport` emits low-feed, frozen-water and under-one-day alerts from the same quality shares that drive mortality, so an observation cannot disagree with the loss it predicts.

## Gaps for an agent

- The mortality settlement has no cold-specific notice; deaths appear as generic herd loss (Low).
- The reserve report's water freeze uses `waterFreezeFraction` with `heated` defaulting to false unless the herd's water quality says heated - the housing-kind shortcut in stage 3 does not reach this read, so the readout and the ration can disagree about whether water is heated (Medium, consequence of H1).

## Verdict

**Functional**: cold-driven demand consumes reserves and drives losses.
