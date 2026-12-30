# Booking, lead time and capacity

## Scope

Verify subscription is idempotent by day, that the 0-day lag and 0 owner-hours
are real, and that repeated calls cannot double-charge 2,000¢ or invent a
capacity limit. Check that the free alternatives remain reachable when the paid
service is not subscribed.

## Evidence matrix

| Gate | Public surface / source symbol | Verified behaviour | Evidence class |
|---|---|---|---|
| Per-visit idempotency | `get_advice` `adviceRequestKeys` | resubmitting the same source/topic on the same day returns `DUPLICATE_ADVICE_REQUEST` (no ledger post) | source-verified |
| Same-day ring cap | `info-advice.ts` `.slice(-24)` | cap can evict an earlier key and permit a repeat charge (PW-21) | source-verified |
| Subscription idempotency | `info-economy.ts` `subscribe` + `info-subscriptions.ts#hasActiveSubscription` | a second `subscribe` for an active id returns `ALREADY_ACTIVE` before any charge | source-verified |
| Subscription capacity | `subscribe` `MAX_SUBSCRIPTIONS = SUBSCRIPTION_CATALOG.length` (4) | one record per catalog offer; no per-farm cap beyond the four catalogue ids; no phantom capacity | source-verified |
| 0-day lag | `PUBLISHED_ADVICE_SOURCES` (`lagDays: 0`) + `makePendingAdviceRequest` (`dueAt = addInfoDays(current, 0)`) | due date is same day, but the delivered signal only appears in `advanceAdviceNight` at Night (PW-17) | source-verified |
| 0 owner-hours | `PUBLISHED_ADVICE_SOURCES` (`ownerHours: 0`) + `chargeAdviceHours(0)` | no hours are charged; however the pre-check `workedHoursToday + 0 > 16` can still refuse with `NO_OPERATOR` when the owner has already logged >16 h (PW-18) | source-verified |
| Subscription lead time | `createActiveSubscription` | 365-day inclusive term, `startedAt = current`; no booking queue or wait | source-verified |
| Free alternatives reachable | `get_advice` with `source: 'extension_bulletin'` / `'neighbour_coffee'` | accepted with no subscription; `coveredBySubscription` false and `costCents: 0`; no eligibility gate | source-verified |
| Free alternatives on the gate | `weatherPending` | no `weatherSignalRequests` staged for the free sources (PW-02) | source-verified |

## Analysis

- Subscription is idempotent per active id and cannot double-charge; cancellation
  is non-destructive (`expiresYearIndex/Day` set to the current clock).
- The paid per-read path charges once per source/topic/day; the 24-entry ring is
  the only replay window, and it requires 24 distinct requests in one day.
- `lagDays: 0` and `ownerHours: 0` are published and respected in the mutation
  path, but the delivery is only at Night and the owner-hours gate still looks
  at the absolute 16-hour cap.

## Outcome

**Partially pass** — idempotency, capacity and free-source reachability hold;
the two "0" promises (lag and owner-hours) are not fully real (PW-17, PW-18).

Evidence class: `source-verified`. Runtime path not re-probed.

