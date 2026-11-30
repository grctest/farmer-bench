# Stage 6 — Settlement

Question: are smoke-damaged grades and spoilage reflected in delivered bushels and revenue?

## Design intent

`lat.md/compliance-trade.md` defines market dockage for smoke-damaged and sample-grade grain.

## What works (source-verified)

- `recordBinEntry` debits value/bushels and sets `smoke_damaged` (`bin-entry.ts:270-358`); `effectiveGradeForLot` (`:803`) reads `lot.grade` at sale and `grade-discounts.ts:43` prices the dock. `crop-quality.ts#grainGradeAfterDrying:1837-1842` preserves non-`high_moisture` grades, so a later aeration cannot overwrite smoke damage (prior finding resolved).

## What is broken / missing for an AI agent

- No settlement defect remains at this stage. The gap is upstream: without a Night dust-fire path (stage 4), there is no smoke damage to settle unless the agent enters the bin.

## How to fix

Add the Night event from finding 1; settlement itself is already correct.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: grade-discounts.ts:43 smoke_damaged=0.35 applied once at sale; prior overwrite resolved.
