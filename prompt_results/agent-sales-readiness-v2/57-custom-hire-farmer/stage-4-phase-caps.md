# Stage 4 - Phase caps

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents` (41), `#cappedAncillaryIncomeCents` (67), `#seasonAncillaryRemainingCents` (32), `SEASON_ANCILLARY_CAP_CENTS` (29), `src/farmbench/tools/registry/finance.ts` (2994-3013).

## What works

- Per-phase caps are 6,000/9,000/4,500/3,000 cents (morning/afternoon/evening/night) and the season ceiling is 4,000,000 cents.
- The handler tracks `recordedThisPhaseCents`, `capPhase`/`capDay`/`capYearIndex` and the season total in `extendedSystems.ancillary`, then pays `min(capped, remainingPhaseCap, remainingSeasonCap)` - the cap is applied at settlement, cumulatively within the phase, and a capped job still posts its real cash movement and returns `OK` with the capped amount in `data` (`finance.ts:3001-3013`).

## What is broken

No defect: the caps truncate the amount, they are not merely reported.

## Fix

None.
