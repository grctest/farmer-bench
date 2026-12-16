# Stage 5 - Season and phase caps

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Phase cap: `phaseAncillaryCapCents` (ancillary-income.ts:41-47) with
  6,000/9,000/4,500/3,000 cents for morning/afternoon/evening/night
  (ancillary-income.ts:17-22).
- Season cap: `SEASON_ANCILLARY_CAP_CENTS = 4_000_000`
  (ancillary-income.ts:29) with `seasonAncillaryRemainingCents`
  (ancillary-income.ts:32-37).
- The handler computes `recordedCents = min(capped.incomeCents, remainingCap,
  remainingSeasonCap)` and posts that amount, returning `grossCents`,
  `recordedCents`, `cappedCents`, phase/season headroom and
  `dominanceTripped`/`dominanceBlocked` in `data` (finance.ts:3001-3013,
  3204-3220), with code `OK` - a cap is reported, not thrown, so no strike is
  accrued.
- The dominance guard `ancillaryDominanceGuard` (ancillary-income.ts:183-193)
  is live at finance.ts:2989 and emits one `ANCILLARY_DOMINANCE` notice when a
  new phase first reaches the ceiling (finance.ts:3153-3170).

## What is broken or missing

- If `recordedCents` is 0 and there is no cost or liability, the handler returns
  `OK` with no ledger posting at all (finance.ts:3044-3065): the "capped call
  still posts real cash" guarantee is true only while some headroom remains;
  at zero headroom the call is a silent no-op (reported in data, but no cash).
- The `night` phase cap is unreachable: the tool is `M/A/E` and the handler maps
  `night` to `evening` (finance.ts:2983-2985), so the 3,000-cent night row is
  dead code.
- The season counter lives on `extendedSystems.ancillary` and resets when
  `capYearIndex` differs (finance.ts:2986-2988), but there is no invariant
  documented here that bounds `incomeCents` by the season cap; a corrupt seam
  could carry a larger value.

## Fix

- Keep the zero-headroom branch but return a distinct informational code (for
  example `CAP_REACHED`) so a no-op is not indistinguishable from a settled
  call; drop the night row or document the mapping; add an invariant check that
  `ancillary.incomeCents <= SEASON_ANCILLARY_CAP_CENTS`.
