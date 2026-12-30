# 6. Advice and imagery

Prompt question: **are advice and imagery dated and flagged on the same schedule?**

## Shared schedule

Both seams use the same 365-day dating algebra and the same pre-expiry warning horizon:

- `lat.md/information-programs.md#Information dating`: "Sensors, subscriptions, consultations and advice reads all reuse this staleness predicate."
- `info-state.ts#ADVICE_FRESHNESS_WARNING_DAYS = 2` (line 268).
- `imagery.ts#IMAGERY_EXPIRY_WARNING_DAYS = 2` (line 84).
- Advice read lifetime: `ADVICE_FRESHNESS_DAYS = 3` (`tools/registry/info-advice.ts:71`), `expiresAt = addInfoDays(current, 3)`.
- Imagery lifetime: product revisit (`satellite_ndvi` 14 days; drone thermal/RGB 7 days), `expiry = addInfoDays(infoDate(clock), profile.revisitDays)`.
- Both use `infoNotExpired` (advice via `activeAdviceReads`/`staleRead`, imagery via `imageryFresh`).
- Both alerts are included in `buildObservation().alerts` (advice via `observe-alerts.ts:3473`; imagery via `observe-views.ts:7618`).

## Runtime probe (seed 1)

Advice:
- Day 1 read (`extension_bulletin/price`) expires day 4.
- Day 2 alert `daysToExpiry: 2`; day 3 `1`; day 4 `0`; day 5 `-1` ("expired 1 day(s) ago").
- After expiry the read is removed from `activeAdviceReads` but remains in `adviceAlerts` (and drives `observe-alerts` stale entries).

Imagery:
- Day 1 order expires day 15; alert first appears day 13 (`daysToExpiry: 2`), day 14 `1`, day 15 `0`; day 16 `-1` and `fresh: false`.
- After refresh, old order still alerts (F1).

## Divergence found

1. **F4 — expired advice produces duplicate alerts.** `info-state.ts#adviceAlerts` has no lower bound (`expiry - now <= 2`), so an expired read still yields `advice:<id>:expiry`; `observe-alerts.ts:3454` separately emits `advice:stale:<id>`; stale delivered signals also yield `advice:stale_signal:<ref>`. On day 13 `buildObservation().alerts` contained three advice alerts for one expired read. The released test `tests/unit/engine/enh-w43-observation-visibility.test.ts > an already-expired read appears once as the stale alert, not as pre-expiry` fails on this.
2. Imagery has the analogous permanent-stale problem (F1) but via retained orders rather than a missing filter.

## Verdict

**Same underlying predicate and same 2-day warning horizon, so the scheduling contract is consistent.** The consistency is only partial in practice because neither seam retires a superseded/expired record from the alert stream: advice duplicates its stale alert, and imagery never clears it.

## Evidence

- `source-verified`: constants and call sites listed above; `observe-alerts.ts:3454-3492`.
- `runtime-probed`: seed-1 day 2–5 advice alerts and day 13/15/16 imagery alerts.
- `test-verified`: the duplicate-alert test fails as described.
