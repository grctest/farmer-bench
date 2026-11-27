# Stage 3 — Grade after days

Check: Check `grainGradeAfterStorageDays`; is the regrade written onto the sellable lot?

## What works

Yes. `grainGradeAfterStorageDays` (`src/farmbench/engine/crop-quality.ts:1862-1888`: US No. 1 -> US No. 2 at 60 days, US No. 3 at 120, sample at 240; storage-sensitive x1.5) is called at `:1198,1224` and writes `grade` onto the lot (`:1210-1214`). `market-system.ts:129-136` uses it again to write `grade` for bushel lots without a storability record.

## What is broken or missing for an AI agent

A lot held past 240 days reaches `sample`, but the observation does not show a countdown; an agent can only see the grade after the nightly tick.

## How to fix

Expose the projected regrade date from the same pure helper so the agent can plan an exit before the haircut.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
