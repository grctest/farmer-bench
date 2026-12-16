# Stage 4 - Cap computation

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents`
  (ancillary-income.ts:41-47) validates the phase and returns the published
  table (morning 6,000, afternoon 9,000, evening 4,500, night 3,000 cents;
  ancillary-income.ts:17-22).
- It is applied to every accepted call through
  `src/farmbench/engine/ancillary-income.ts#cappedAncillaryIncomeCents`
  (ancillary-income.ts:67-75) at finance.ts:3007.
- The season cap is applied cumulatively by phase/day stamps on
  `extendedSystems.ancillary` (`capYearIndex`, `capDay`, `capPhase`,
  `recordedThisPhaseCents`, finance.ts:2986-3000, 3180-3189).

## What is broken or missing

- The `night` cap row is unreachable: the tool is `M/A/E` (finance.ts:2751) and
  the handler maps `night` to `evening` (finance.ts:2983-2985).
- There is no persisted invariant bounding `extendedSystems.ancillary.incomeCents`
  by `SEASON_ANCILLARY_CAP_CENTS`; the handler trusts the seam it writes.
- Per-phase accounting relies on `capDay`/`capPhase` equality; a restored old
  snapshot with a future day would reset `alreadyRecorded` to zero and allow a
  second full phase cap.

## Fix

- Delete the `night` row or document the evening mapping; add an invariant to
  the hub that the ancillary seam is non-negative and <= the season cap and that
  `recordedThisPhaseCents <= phaseAncillaryCapCents(capPhase)`.
