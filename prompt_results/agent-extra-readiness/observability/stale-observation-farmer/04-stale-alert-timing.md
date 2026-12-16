# Stage 4 - Stale alert timing

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

`src/farmbench/engine/imagery.ts#imageryAlerts` (imagery.ts:364-380):

- computes `days = imageryDaysToExpiry(order, now)` with `now = infoDate(clock.yearIndex, clock.day)`;
- keeps an order when `days < 0 || days <= IMAGERY_EXPIRY_WARNING_DAYS` (2);
- message: "expires in N day(s)" when 0 <= days <= 2, "is stale" when days < 0;
- severity `low` while expiring, `medium` once expired.

So the alert fires *before* expiry (a warning window), not only at or after expiry. The prompt's suspicion that it fires only after expiry does not reproduce. The alert is recomputed each build from the order list, so it clears when the reading is refreshed.

## What is broken or missing

- On the expiry day itself (`days === 0`) the message says "expires in 0 day(s)" while `infoNotExpired` still treats it as valid - the wording reads as expired but the artifact is still usable; only `days < 0` is stale.
- No alert is raised for an order whose noise/cloud confidence is poor but which is not near expiry.

## Fix

- Word day 0 as "expires today (still usable)" and add a confidence-based advisory using the stored noise/cloud fields.
