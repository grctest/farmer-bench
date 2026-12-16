# Stage 3 - Dominance guard

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard`
  (ancillary-income.ts:183-193) reports true when the gross call is at or above
  the phase cap or the season income is at or above the season cap.
- It has a live caller: `record_ancillary_income` computes `dominanceTripped`
  at finance.ts:2989-2993 before settlement.
- It is not merely advisory: `dominanceBlocked = dominanceTripped &&
  (remainingCap === 0 || remainingSeasonCap === 0)` (finance.ts:3005-3006)
  zeroes the recorded amount, and the notice carries the high-severity code
  (finance.ts:3153-3170).
- The season cap is enforced numerically through
  `remainingSeasonCap` in `recordedCents` (finance.ts:3003-3012), independent of
  the guard's boolean.

## What is broken or missing

- The guard is a pure predicate over caller-visible numbers; it returns a
  boolean with no reason and no remaining headroom. The handler re-derives
  remaining headroom itself, so the guard's verdict and the actual block can
  drift if either changes.
- The notice fires whenever `dominanceTripped` and not blocked and nothing was
  recorded yet this phase (finance.ts:3154) - so the message says "further
  capped work earns nothing" on a call that did post.

## Fix

- Return `{ blocked, reason, remainingCents }` from the guard and use that
  single result for both the block and the notice wording.
