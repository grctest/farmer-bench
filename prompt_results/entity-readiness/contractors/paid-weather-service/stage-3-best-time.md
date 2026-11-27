# Stage 3 — Best time to engage (0-day lag, 3-day freshness)

**Gate verdict:** Reachable = pass; Observable = partial; Effective = fail. **Stage: partially functional** (fee/accuracy/freshness are disclosed before purchase, but the useful window is unenforced and the payload is not a forecast).

## Question

With 0-day lag and `ADVICE_FRESHNESS_DAYS = 3`, can the agent see fee, accuracy, freshness and free alternatives before subscribing, and is the forecast useful for a morning-of work window?

## Evidence matrix

| Claim | Status | Source symbols (file:line) | Evidence class |
|---|---|---|---|
| Fee/accuracy/bias/lag/ownerHours visible before buying | Holds — `sources` table returned by no-source `get_advice`; `get_subscriptions` publishes catalogue | `info-advice.ts:67-83,84-102`; `info-economy.ts#get_subscriptions:502-531` | source-verified |
| Subscription price visible before buying | Holds — `SUBSCRIPTION_CATALOG` (weather_premium 18,000¢, 365 days, noise 0.6, covers paid_weather_service) | `info-subscriptions.ts#SUBSCRIPTION_CATALOG:47-58`; `info-economy.ts:522` | source-verified |
| 0-day lag real | Holds — `advisedLagDays(0, …)` ≥ 0; `observedAt = offsetInfoDays(current, 0)` | `info-subscriptions.ts#advisedLagDays:178-188`; `info-advice.ts:157-161,263` | source-verified |
| `freshnessDays: 3` reported | Holds as metadata only | `info-advice.ts#ADVICE_FRESHNESS_DAYS:40-41`, `:97-98,264-265` | source-verified |
| Freshness window enforced / stale rejected | **Does not hold** — no stored advice artifact, no `expiresAt` check, no consumer | `info-advice.ts:264-265`; `info-state.ts#infoNotExpired:212-221`; grep `expiresAt` in advice path | source-verified |

## End-to-end trace

| Step | Detail | Symbol / location | Class |
|---|---|---|---|
| Public tool / schema | `get_advice()` (no source) → discovery report; `get_subscriptions()` → catalogue | `info-advice.ts:84-102`; `info-economy.ts:502-531` | source-verified |
| Registration / availability | Both phase `*`, domain `observe`, no prerequisites | `info-advice.ts:46-51`; `info-economy.ts:505-509` | source-verified |
| Handler | `sources` built from `PUBLISHED_ADVICE_SOURCES`; `coveredBySubscription` from `advisedVisitCostCents === 0` | `info-advice.ts:67-83` | source-verified |
| Engine mutation | No-source read is free and read-only | `info-advice.ts:84-102` | source-verified |
| Scheduler / Night caller | None | — | source-verified |
| Persisted state / invariants | `lastForecastYearIndex`/`lastForecastDay` exist in state type but have no producer | `state/types.ts:235-236`; `invariants-sensing-marketing-water.ts:570-572` | source-verified |
| Observation / alert | No subscription/freshness alert, deadline or opportunity | `observe.ts#buildObservation`; `profit-opportunities.ts` (grep: no match) | source-verified |
| Ledger / NAV settlement | None for discovery read | — | source-verified |

## Findings

- **PWS-02 (High)**: `ADVICE_FRESHNESS_DAYS = 3` is a label on the response; no expiry record is stored and no stale rejection exists. Historical analogues: `information-staleness-farmer` F2/F4.
- **PWS-14 (Low)**: `lastForecastYearIndex`/`lastForecastDay` are validated but never written — dead state fields.
- **PWS-10 (Medium)**: the agent cannot discover the mechanic from its primary observation or profit-lever list.

Runtime: **not re-probed**. Source-only disclosure trace is sufficient to establish what is shown; it cannot prove a dispatcher path succeeds.
