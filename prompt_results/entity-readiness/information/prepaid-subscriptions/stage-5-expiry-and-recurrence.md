# Stage 5 — Expiry and recurrence

## Scope

An expired feed stops benefiting advice with a visible enabling tool, and a
second season cannot reuse the prepaid term.

## Outcome

**Partially functional (source-verified).** Expiry stops every benefit because
all consumers read through `activeSubscriptions`; the prepaid term cannot be
reused after it lapses. However, expiry is silent: no notice or alert fires,
and `get_subscriptions` hides expired records entirely. The only visible
expiry hint is in the no-source `get_advice` summary branch.

## Trace

| Gate | Evidence |
|---|---|
| Expiry predicate | `activeSubscriptions` (`info-subscriptions.ts:127`) uses `infoNotExpired` (`info-state.ts:342`, inclusive); every benefit reader filters through it (`adviceSubscriptionMultiplier`, `advisedLagDays`, `advisedVisitCostCents`, `subscriptionNoiseMultiplier`, `hasActiveSubscription`). |
| Night / transition | No dedicated sweep exists. Expiry takes effect passively on the next read after the inclusive expiry day; there is no `expiryNight`, no notice, no alert in `observe-alerts.ts`. |
| Recurrence | `createActiveSubscription` recomputes `expiresYearIndex`/`expiresDay` from the new purchase day (`info-subscriptions.ts:103`); `pruneExpiredSubscriptions` (`:142`) drops the old record on the next purchase; a second season must pay again (ledger posts again). |
| Visible enabling tool | `get_advice` with no source publishes `expiredSubscriptionIds`, `inactiveOfferId` and `enablingTool: 'subscribe'` (`info-advice.ts:442-462`); `subscribe` purchase includes `available` id list on unknown id; `profit-opportunities.ts:400` publishes a `subscribe` opportunity. |
| Observation gap | `get_subscriptions` returns only `activeSubscriptions` (`info-economy.ts:680`) with no `expired` field (contrast `get_sensors` `:440`, which publishes `expired`). `buildObservation` publishes only active `subscriptionIds`. |
| Persisted state | Expired records remain in `subscriptionRecords` until the next purchase prunes them; id uniqueness is re-usable only after expiry. |
| Invariant | `assertSubscriptions` (`invariants-community.ts:300`) does not check `startedAt` or that `expires - startedAt` equals the catalog `durationDays - 1`. |
| Ledger / NAV | No recurring charge or refund; expiry posts nothing. NAV does not hold a prepaid asset. |
| Evidence class | `source-verified` |

## Evidence matrix

| Check | Anchor | Result |
|---|---|---|
| Expired feed stops advice benefit | every reader filters `activeSubscriptions` | yes |
| Expired feed stops fee waiver/lag | `advisedVisitCostCents` / `advisedLagDays` | yes, returns to catalog values |
| Expired weather premium stops forecast detail | `hasActiveSubscription` (`registry/observe.ts:618`) | yes |
| Second season cannot reuse term | new `createActiveSubscription` sets fresh expiry; old record pruned | yes |
| Expiry visible with enabling tool | no expiry notice; only `get_advice` no-source summary | **gap (F-02)** |
| Expiry visible in `get_subscriptions` | expired records omitted, no `expired` list | **gap (F-02)** |
| Invariant pins term | `assertSubscriptions` checks terms but not expiry arithmetic | **gap (F-03)** |

## Findings

- **F-02 (Low):** Silent expiry transition. Consider publishing
  `expiredSubscriptionIds` + `enablingTool: 'subscribe'` on
  `get_subscriptions`, in `buildObservation`, and in `observe-alerts.ts`.
- **F-03 (Low):** `assertSubscriptions` does not pin `startedAt` or
  `expires = startedAt + durationDays - 1`, so a tampered record can extend a
  prepaid term.

