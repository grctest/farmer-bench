# Stage 4 - Phase caps: is `cappedAncillaryIncomeCents` enforced at settlement?

## Intended

One per-phase cap for **all** ancillary income combined, plus a season ceiling.

## Source

- `PHASE_CAP_CENTS` (`ancillary-income.ts:21-26`): morning 6,000, afternoon 9,000, evening 4,500, night 3,000; `SEASON_ANCILLARY_CAP_CENTS = 4,000,000`.
- `cappedAncillaryIncomeCents` is enforced in `record_ancillary_income` (`finance.ts:2894`), with `remainingCap` from `extendedSystems.ancillary.recordedThisPhaseCents` and `remainingSeasonCap` from `extendedSystems.ancillary.incomeCents`.
- `accept_custom_job` also enforces it (`custom-job-market.ts:480-500`), but its phase/season usage comes from `customJobs.settled` - a **separate ledger** from `extendedSystems.ancillary`.

## Assessment

Enforced per path, but not globally (F1, medium). The docs say the cap covers "all ancillary income combined" (`ancillary-income.ts:15-19`); two independent counters mean the same phase can pay up to 6,000 + 6,000 in the morning via the two tools, and the season ceiling can be exceeded up to twice. Fix: store phase/season usage in one shared state slice (e.g. `extendedSystems.ancillary`) written by both tools, or route `accept_custom_job` through `record_ancillary_income`'s cap accounting.

Also F6 (low): `PHASE_CAP_CENTS.night` is unreachable - `record_ancillary_income` is `M/A/E` and both paths map `night` to `evening` (`finance.ts:2900`, `custom-job-market.ts:395`), so the 3,000 night cap never applies.

Runtime: not re-probed.
