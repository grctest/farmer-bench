# Findings and fixes

Ranked Critical / High / Medium / Low. Each finding is source-verified with a
live-caller chain; no runtime probe was run in this pass (batch rules), so
runtime behavior is **not re-probed**.

No Critical, High or Medium findings.

## SUB-01 - Low - A zero-cost source is labelled `coveredBySubscription`/`subscriptionWaiver` even with no subscription

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`
  sets `coveredBySubscription: advisedVisitCostCents(...) === 0` (370-376) and
  `subscriptionWaiver: visitCostCents === 0` (737).
  `src/farmbench/engine/info-subscriptions.ts#advisedVisitCostCents` (176-186)
  returns 0 for any source whose catalog cost is 0, covered or not. Four sources
  cost 0 (`PUBLISHED_ADVICE_SOURCES`: neighbour_coffee, extension_bulletin,
  farm_lender, equipment_dealer; `src/farmbench/engine/info-network.ts:54-135`).
- **Why:** the agent reads "covered by subscription" for free sources when it
  owns nothing, so it cannot tell which sources a subscription actually covers
  from the read response; it must cross-check `get_subscriptions`.
- **Exact fix:** derive the flag from coverage
  (`hasActiveSubscription`/`coveredSourceIds.includes(source.id)`), or publish a
  separate `freeSource` boolean and reserve `coveredBySubscription` for paid
  coverage.
- **Positive regression scenario:** with no subscription, a free source reports
  `coveredBySubscription: false, freeSource: true`; with market_news, the
  analyst reports true.
- **Negative regression scenario:** the actual charge stays 0 for free sources
  and for covered paid sources.

## SUB-02 - Low - `subscribe` quotes an expiry one day later than the persisted expiry

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/info-economy.ts:543-548` returns
  `expiresAt: addInfoDays(current, offer.durationDays)`;
  `src/farmbench/engine/info-subscriptions.ts#createActiveSubscription`
  (103-124) stores `addInfoDays(startedAt, durationDays - 1)` because expiry is
  inclusive (`activeSubscriptions` -> `infoNotExpired`, 126-140).
- **Why:** an agent that plans around the returned date believes the feed lasts
  one day longer than it does; the stored record and every consumer use the
  earlier date.
- **Exact fix:** return the stored expiry
  (`{ yearIndex: subscription.expiresYearIndex, day: subscription.expiresDay }`).
- **Positive regression scenario:** the response date equals the date after
  which `activeSubscriptions` drops the record.
- **Negative regression scenario:** a 365-day term still spans exactly 365
  calendar days.

## Notes (not findings)

- `subscriptionNoiseMultiplier` is an aggregate readout; real per-source
  fidelity reaches advice through `adviceSubscriptionMultiplier` and scouting
  through `scoutingSubscriptionMultiplier`. Both are live.
- The legacy `info.subscriptions` string array is written by `subscribe` and
  only invariant-checked; `subscriptionRecords` is the live authority.
- The A/B evidence run was not performed: **not re-probed**.
