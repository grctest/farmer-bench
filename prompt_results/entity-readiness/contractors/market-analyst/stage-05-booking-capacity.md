# Stage 5 - Booking, lead time and capacity

Verdict: **Functional.** Requests are idempotent by day/topic, the lag is integer days, owner hours are charged, and there is no invented analyst capacity.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Request key is source/topic/subject/day | `adviceRequestKey:156-166` | source-verified |
| Duplicate request on the same day is refused before charging | `registry/info-advice.ts:470-490` | source-verified |
| Owner hours are charged | `chargeAdviceHours` (`market-advice.ts:175-199`); `source.ownerHours` |
| Owner-hour budget is shared with other advice | `adviceOwnerHoursToday:168-172` |
| Lag is whole days via `addInfoDays` | `market-advice.ts#advanceAdviceNight` | source-verified |
| No capacity limit | no slot predicate on `get_advice` | source-verified |
| Pending and delivered lists are bounded | 24 each (`:55-57`) | source-verified |
| Fee charges once per request key | dedupe before the ledger post | source-verified |

## Trace

`get_advice` -> request key -> dedupe -> fee + hours -> pending -> Night delivery.

## Notes

- A zero-cost read under a market-news subscription is not blocked by negative cash (description); the fee path is state-derived.
