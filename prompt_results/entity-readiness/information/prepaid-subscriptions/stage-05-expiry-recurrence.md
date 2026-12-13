# Stage 5 — Expiry and recurrence

An expired feed stops benefiting advice immediately (all reads filter by `infoNotExpired`), the buy tool remains visible, and a second season gets a fresh term rather than reusing the prepaid one. There is no proactive expiry notice.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Inclusive expiry | `infoNotExpired` (`src/farmbench/engine/info-state.ts`); term set at `info-subscriptions.ts:108-112` | source-verified |
| Reads filter expired | `activeSubscriptions` used by `adviceSubscriptionMultiplier`, `advisedLagDays`, `advisedVisitCostCents`, `subscriptionNoiseMultiplier`, `scoutingSubscriptionMultiplier` (`info-subscriptions.ts:127-296`) | source-verified |
| No term reuse | `subscribe` prunes expired records (`pruneExpiredSubscriptions`, `info-subscriptions.ts:142-147`, called `info-economy.ts:480-485`) and creates a fresh `createActiveSubscription` with a new `startedAt`/expiry (`521-524`) | source-verified |
| Visible enabling tool | `subscribe`/`get_subscriptions` stay registered and provider-visible (`registry.ts:986-988`); observe info slice publishes `availableSubscriptions` with `enablingTool: 'subscribe'` (`observe.ts:3463-3470`) | source-verified |
| Expiry visible while active | `expiresYearIndex`/`expiresDay` on each active record returned by `get_subscriptions` (`info-economy.ts:565-573`) | source-verified |
| No expiry alert | no subscription alert exists in `observe-alerts.ts`; `adviceAlerts` covers advice reads only (`src/farmbench/engine/info-state.ts`) | source-verified |
| Invariant | `assertSubscriptions` unique known ids, bounded array (`invariants-community.ts:284-320`) | source-verified |

## Trace

- Public action: `get_subscriptions`, `subscribe`, `get_status` info slice.
- Handler: `info-economy.ts:458-591`.
- Engine mutation: a renewal creates a new record after pruning the old one.
- Scheduler/Night: no subscription billing or expiry job; evaluation is read-time.
- Persisted state/invariants: `subscriptionRecords` (max 4 by catalog size).
- Observation: active records with expiry; per-source multipliers drop to 1 on expiry.
- Ledger/NAV: renewal posts a new cash expense (stage 2); no asset is carried.
- Evidence: source-verified.

## Findings

- **PS-01 (Low):** an expired feed simply disappears from `get_subscriptions` (which lists active records only) and no alert or expired marker is published; the agent must infer expiry from a multiplier returning to 1 and re-buy from the catalogue. The enabling tool is visible, but the transition is silent.
- **PS-04 (Low, shared with stage 1):** the handler's 12-slot cap is dead against a 4-feed catalog.

## Verdict

**Fully functional.** Expiry is honest, benefit stops at the right boundary, and a second season starts a new term; observability of the expiry transition is the only gap (PS-01).
