# Stage 5 - Booking, lead time and capacity

Verdict: **Functional.** Reads are idempotent by day/topic, the lag and owner-hours are real, and there is no invented capacity.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Request key includes year/day/source/topic | `market-advice.ts#adviceRequestKey:156-166` | source-verified |
| Duplicate same-day read is refused before charging | `registry/info-advice.ts:470-490` (`DUPLICATE_ADVICE_REQUEST`) | source-verified |
| Owner hours are 0 for this source | source row `ownerHours: 0`; `chargeAdviceHours` still runs | source-verified |
| Lag is 0 days | source row; `advisedLagDays` | source-verified |
| No capacity limit | no slot predicate on `get_advice` | source-verified |
| Subscription is idempotent per term | active subscription records with expiry (`info-subscriptions.ts`) | source-verified |

## Trace

`get_advice` -> request key -> dedupe -> fee -> read persisted -> Night delivery for staged signals.

## Notes

- Zero owner-hours is genuine for this source, so the 16-hour wellbeing cap is never the reason a weather read fails.
