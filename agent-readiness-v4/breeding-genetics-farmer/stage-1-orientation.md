# Stage 1 — Orientation (v4)

## Intended behavior

`prompts/47` §3.1 requires herd status, pedigree and inbreeding reads, and visibility of parent quality and ceiling headroom.

## Current state

**Works.** `get_genetics` returns `herdId`, `speciesId`, `ageDays`, `avgWeightKg`, `goal`, `recommendations`, `ledger`, `ledgerTotal`, `ledgerCursor`, `activeHead` and `pedigreeDepthCap` (probe). An adult purchase now writes a valid `bornYearIndex:0`/`bornDay:281` genetics record and `daysSinceBirth:450` (probe), so orientation reflects a real mature herd.

**Broken/missing.** BG-04 still-open: `pedigreeInbreedingPct`/`geneticsStatusForHerd` (`src/farmbench/engine/livestock-cohorts.ts:930,968`) have no tool caller, so `get_genetics` inbreeding comes from caller-supplied `ancestors`, not the real ledger. BG-10 still-open: no genetics block, ranking or ceiling headroom in `buildObservation`. BG-03: decision args absent from schemas.

## Fix

Build `get_genetics` candidates from `geneticsStatusForHerd`, add a per-herd genetics/ceiling-headroom observation block, and expose mating keys in schemas.

## Verdict

Herd orientation is safe and real; pedigree truth and ceiling headroom are still not surfaced.
