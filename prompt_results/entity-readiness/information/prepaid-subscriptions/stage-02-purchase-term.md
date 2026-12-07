# Stage 2 - Purchase and term

`createActiveSubscription` posts one cash expense, records a unique id and an expiry day, and a
duplicate purchase or stale feed fails safely.

## Evidence matrix

| Gate | Result | Evidence (file:line) | Evidence class |
| --- | --- | --- | --- |
| Exposed | Pass | `subscribe` info-economy.ts:451-546 | source-verified |
| Reachable | Pass | cash check :504-513, owner-hours check :514-517 | source-verified |
| Executed - one expense | Pass | `payCash(state, offer.costCents, ...)`, info-economy.ts:522-526; info-common.ts:55-81 | source-verified |
| Executed - unique id | Pass | `subscriptionId` from catalog, `createActiveSubscription`, info-subscriptions.ts:103-120 | source-verified |
| Executed - expiry day | Pass | `addInfoDays(startedAt, durationDays)`, info-subscriptions.ts:108-115 | source-verified |
| Executed - duplicate | Pass | `hasActiveSubscription` -> `ALREADY_ACTIVE`, info-economy.ts:484-496; info-subscriptions.ts:146-154 | source-verified |
| Executed - stale feed | Pass | `retained = pruneExpiredSubscriptions(...)`, info-economy.ts:480-483; write uses `retained`, :527 | source-verified |
| Effective - capacity | Pass | `retained.length + 1 > MAX_SUBSCRIPTIONS`, info-economy.ts:497-503 | source-verified |
| Observable - rejection | Pass | `UNKNOWN_ID`, `ALREADY_ACTIVE`, `LIMIT_REACHED`, `INSUFFICIENT_FUNDS`, `NO_OPERATOR`, non-destructive | source-verified |
| Settled once | Pass | single `payCash`; no second posting | source-verified |
| Repeatable | Pass | after expiry the feed can be bought again (retained excludes it) | source-verified |

## Trace

- Public tool/action: `subscribe` (info-economy.ts:451).
- Registration/availability: phase `*`, observe domain, no predicate.
- Handler: info-economy.ts:457-544.
- Engine mutation: `createActiveSubscription` (info-subscriptions.ts:103-120) and record append
  (info-economy.ts:527-535).
- Scheduler/Night: none.
- Persisted state/invariants: `subscriptionRecords` and `subscriptions` (info-economy.ts:531-534).
- Observation/alert: `get_subscriptions`.
- Ledger/NAV: `payCash` debit `professional_fees` / credit `cash`.
- Symbols: `createActiveSubscription`, `hasActiveSubscription`, `pruneExpiredSubscriptions`.
- Evidence class: source-verified; runtime not re-probed.

## Notes

Duplicate protection is real and stale records are pruned on the next purchase. `subscriptions`
(the id array) is not pruned until that next purchase, but every benefit reads
`subscriptionRecords` through `activeSubscriptions`, so an expired id in the array grants
nothing (SUB-03, Low).

Term arithmetic: `durationDays` is 365 and `infoNotExpired` is inclusive (info-state.ts:324-332),
so a feed bought on day 1 still reports on day 1 of the next year - effectively 366 calendar days.
Minor off-by-one (SUB-06, Low).
