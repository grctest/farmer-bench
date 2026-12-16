# Stage 4 - Condition baseline

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/machinery.ts#fullConditionValueCents` (479), `#assetFullConditionValueCents` (470), `#USED_MACHINE_CONDITION` (632), `src/farmbench/engine/scenario.ts#buildStartingState` fleet construction (587-640), `src/farmbench/tools/registry/machinery.ts` used-machine purchase (1177-1201).

## What works

- `fullConditionValueCents` is a stamped, hours-independent basis: the machine's `fullConditionValueCents` field when present, else `resaleValueCents * 100 / condition`.
- The opening fleet stamps the catalog anchor divided back out of its condition-adjusted resale, then persists `resaleValueCents` through `withRecomputedResale`; a startup invariant (`scenario.ts:625-640`) rejects any drift of the basis or a resale above the catalog anchor.
- `USED_MACHINE_CONDITION = 58` is the single used-equipment condition baseline for used purchases and scripted replay (`machinery.ts:947`, `1177`, `1190`, `1201`), so used kit is not priced as new.
- Hours accrue on `engineHours` without touching the full-condition basis, so the two dimensions stay separable.

## What is broken

- The startup invariant checks only an upper bound (`resaleValueCents > anchor`); a zero or negative resale would pass. Low.

## Fix

Also assert `machine.resaleValueCents > 0` (or equals the same-day `realisticResaleValueCents`) in the opening-fleet invariant.
