# Stage 5 — Expiry and recurrence (prepaid information feeds)

**Verdict: Partially functional** [source-verified]. `infoNotExpired` stops every benefit on the inclusive 365-day boundary, and a second season cannot reuse the term. However, no tick/Night path prunes expired records: they persist in `subscriptionRecords` and the `subscriptions` id list until a later `subscribe`, and the only visible renewal hint is inside the `get_advice` free read (PS-03). The returned `expiresAt` is an inclusive last-valid day that is not labelled as such and differs from the sensor/imagery convention (PS-04).

Persona record: seed `3`, ruleset `standard`, opening `standard`, horizon 365 days with a source-level second-season check. Runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | `pruneExpiredSubscriptions` and `activeSubscriptions` are exported readers; no separate "renew" tool is advertised — renewal reuses `subscribe`, named by `enablingTool` in `get_advice` (:429). |
| Reachable | pass | `get_advice` free read is phase `*`, no prerequisite; `subscribe` re-open at any date after expiry passes the dupe guard because `hasActiveSubscription` filters on `infoNotExpired` (:150-158, :262-268). |
| Executed | partial | Benefit expiry is executed by `activeSubscriptions` filtering on `infoNotExpired` at every read. Record pruning is executed only inside `subscribe` (:511-514); no Night/tick caller exists (PS-03). |
| Effective | pass | On the first invalid day the feed no longer contributes to `adviceSubscriptionMultiplier`, `advisedVisitCostCents`, `advisedLagDays`, `scoutingSubscriptionMultiplier`, strip-trial noise, the weather-band premium or the info-slice `subscriptionIds`. |
| Observable and recoverable | partial | `get_advice` free read publishes `expiredSubscriptionIds`, a single `inactiveOfferId` and `enablingTool: 'subscribe'` (:408-431); `adviceAlerts` covers retained advice reads, **not** subscription expiry. The observation info slice publishes only active ids and has no expiry/renewal alert. |
| Settled and durable | pass | No refund or recurring charge; the prepaid term is not extended past its inclusive expiry. `assertSubscriptions` keeps expired-but-retained records catalog-pinned. NAV carries no unexpired-value asset (PS-05). |
| Repeatable and economical | partial | A second-season purchase is a new `subscribe` call with a new cash expense and a new id/expiry; the old term cannot be reused. Economics not runtime-probed. |

## Trace

| Seam | Detail |
|---|---|
| Public tool / action + exact schema | `get_advice` (`sourceId` empty → free status read) and `subscribe`; both closed schemas; `get_subscriptions` shows active records + catalogue only. |
| Registration / availability predicate | `infoAdviceToolEntries` order 54, `infoEconomyToolEntries` orders 80/80.5; domain `observe`, phase `*`, no predicate. |
| Handler | `info-advice.ts#get_advice` free-read branch :389-435; `info-economy.ts#subscribe` :467-582. |
| Engine mutation | None at expiry: `activeSubscriptions` / `pruneExpiredSubscriptions` filter in memory. `subscribe` writes `[...retained, subscription]`, physically dropping expired records on repurchase. |
| Scheduler / Night caller | **None** — no `advance*Night` or tick helper touches `subscriptionRecords` (verified by repo-wide search; only `info-economy.ts`, `info-advice.ts`, `observe.ts` and the invariant read them). |
| Persisted state / invariants | `ActiveSubscription.expiresYearIndex` / `expiresDay`, `InfoEconomyExtension.subscriptionRecords` and `subscriptions`; `assertSubscriptions` validates expiry shape (year >= 0, day 1..365) and catalog terms; it does **not** reject expired records. |
| Observation / alert | `get_advice` expired block with `enablingTool: 'subscribe'`; `adviceAlerts` (`info-state.ts#adviceAlerts`) for advice reads only; `buildObservation` info slice has no subscription-expiry row. |
| Ledger / NAV settlement | No settlement at expiry; the single purchase posting remains. No refund, no amortisation, no residual asset (PS-05). |
| Exact source symbols | `info-subscriptions.ts#activeSubscriptions`, `#pruneExpiredSubscriptions`, `#hasActiveSubscription`, `#createActiveSubscription`; `info-state.ts#infoNotExpired`, `#addInfoDays`, `#adviceAlerts`; `info-advice.ts#get_advice`, `#staleRead`; `info-economy.ts#subscribe`, `#get_subscriptions`, `#informationNetworkSnapshot`; `observe.ts#buildObservation`; `invariants-community.ts#assertSubscriptions`. |
| Evidence class | source-verified. |

## Expiry algebra (source-verified)

`createActiveSubscription` stores `expires = addInfoDays(startedAt, durationDays - 1)` (:108-112). `addInfoDays` = `yearIndex*365 + day - 1 + days`, wrapped into the next year (`info-state.ts#addInfoDays` :320-329). `infoNotExpired` uses `current_absolute <= expiry_absolute` (:337-345). Day-1 year-0 purchase → expiry year 0 day 365 → exactly 365 valid days; year 1 day 1 is invalid. Every consumer calls one of these helpers, so there is no per-consumer off-by-one in **benefit withdrawal**.

`subscribe` echoes `expiresAt: { yearIndex, day }` (:573-577) without an `inclusive` flag or a `durationDays` field on the record. Sensors use `addInfoDays(installedAt, lifetimeDays)` (`info-sensors.ts#sensorCatalogExpiry` :115-123) and imagery uses `+ revisitDays`; both are read under the same inclusive predicate. This is the unlabelled/off-by-one convention drift recorded as PS-04.

## Recurrence (source-verified)

- `hasActiveSubscription` filters on `infoNotExpired`, so an expired id does not block repurchase.
- `pruneExpiredSubscriptions` drops expired records when `subscribe` writes state, keeping `retained.length` bounded to the number of distinct catalog ids.
- `assertSubscriptions` caps `subscriptionRecords` at `SUBSCRIPTION_CATALOG.length` and rejects a duplicate id, so a second season cannot create a second live record for the same feed.
- A renewal is a fresh `payCash` of the full catalog price; no carry-over of unused term exists.

## Guard paths (source-verified)

- A retained read past its own expiry → `STALE_ADVICE` with `enablingTool: 'get_advice'` (`info-advice.ts#staleRead` :213-231), independent of subscription state.
- An expired subscription id supplied again → allowed by `hasActiveSubscription`, then a new purchase and a new expiry day are written.
- A forged expiry far in the future is structurally legal (`expiresYearIndex` only checked non-negative), but catalog terms remain pinned; no runtime probe of that path was performed.

## Findings

- **PS-03 (Medium)** — expired subscription records persist with no Night/tick sweep and no observation-level renewal alert. See [findings-and-fixes.md](findings-and-fixes.md#ps-03).
- **PS-04 (Low)** — inclusive expiry day is published without an `inclusive` label and uses a different convention from sensors/imagery. See [findings-and-fixes.md](findings-and-fixes.md#ps-04).
- **PS-05 (Low)** — no unexpired-value asset offsets the day-1 expense. See [findings-and-fixes.md](findings-and-fixes.md#ps-05).
