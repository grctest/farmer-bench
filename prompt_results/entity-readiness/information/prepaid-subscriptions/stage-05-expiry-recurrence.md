# Stage 5 - Expiry and recurrence

An expired feed stops benefiting advice with a visible enabling tool, and a second season cannot
reuse the prepaid term.

## Evidence matrix

| Gate | Result | Evidence (file:line) | Evidence class |
| --- | --- | --- | --- |
| Expiry filters benefit | Pass | every benefit path calls `activeSubscriptions`, info-subscriptions.ts:123-136, :158-168, :178-180, :196-198, :235-239 | source-verified |
| Expiry is inclusive | Pass | `infoNotExpired`, info-state.ts:324-332 | source-verified |
| Visible enabling tool | Partial | only `get_advice` with no source reports `expiredSubscriptionIds`/`inactiveOfferId`/`enablingTool:'subscribe'`, info-advice.ts:407-430; `get_subscriptions` lists active only, info-economy.ts:556-587 | source-verified |
| Second season cannot reuse | Pass | expired record is not active; repurchase required, info-economy.ts:480-527 | source-verified |
| Renewal path | Pass | `subscribe` after expiry is allowed (retained excludes the old record) | source-verified |
| Persistence across year | Pass | records carry `expiresYearIndex/expiresDay`; year is 365 days, info-state.ts:307-316 | source-verified |
| Prune | Partial | `pruneExpiredSubscriptions` called only inside `subscribe`, info-economy.ts:480; no Night prune | source-verified |
| Repeatable | Pass | second purchase creates a fresh term | source-verified |

## Trace

- Public tool/action: `subscribe` (info-economy.ts:451), `get_subscriptions` (:550),
  `get_advice` (info-advice.ts:238).
- Registration/availability: phase `*`, observe domain, no predicate.
- Handler: info-economy.ts:457-544; info-advice.ts:407-430.
- Engine mutation: none at expiry (records retained; benefit filtered).
- Scheduler/Night: no subscription-expiry job.
- Persisted state/invariants: `subscriptionRecords`, `subscriptions`.
- Observation/alert: `get_advice` no-source branch.
- Ledger/NAV: no asset value counted for a prepaid term (it is an expense, not NAV), so no expiry
  NAV adjustment is needed.
- Symbols: `activeSubscriptions`, `pruneExpiredSubscriptions`, `hasActiveSubscription`.
- Evidence class: source-verified; runtime not re-probed.

## Notes

Expiry is enforced on every benefit path, so an expired feed cannot be reused. The gap is
observability: the entity's own status tool (`get_subscriptions`) silently drops expired feeds
and gives no renewal hint; the agent only learns of expiry from `get_advice` with no source
(SUB-02, Medium). `pruneExpiredSubscriptions` is a thin alias with one caller (SUB-04, Low).
