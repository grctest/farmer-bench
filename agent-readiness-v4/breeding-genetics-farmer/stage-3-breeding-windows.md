# Stage 3 — Breeding windows (v4)

## Intended behavior

`prompts/47` §3.3 requires breeding windows, gestation advance and natural-service vs AI paths to be reachable.

## Current state

**Works (F-B/F-C/F-D/F-E preserved).** `breed` (natural and AI) is reachable and settles (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:206-534`); default `gestationDays` uses `BREEDING_WINDOWS` (`:227-231`); `advanceGestation` runs from `advanceHerdGestation` and the Night tick (`src/farmbench/engine/livestock-breeding.ts:246`, `livestock-tick.ts:338`); `parturition` is consumed (`registry-livestock-husbandry.ts:1278-1372`), surfaced in observation and passes colostrum reserve (`:1343-1356`).

**Fixed since v3 (BG-02).** An adult purchase now stores `daysSinceBirth:450` (`registry-livestock-sales.ts:1090-1093,1174`), satisfying the 450-day cow floor at buy time; the breed handler reads it (`registry-livestock-husbandry.ts:285`). Probe confirmed a purchased adult herd with `daysSinceBirth:450`.

## Fix

None for window reachability; keep a regression that a purchased adult can breed after a Night tick (and that `BREEDING_WINDOWS` still supplies 283 days for cows).

## Verdict

Breeding windows and gestation are fully reachable — the v3 age-floor blocker is gone.
