# Stage 5 — Booking, lead time and capacity

**Gate verdict:** Executed = pass; Repeatable = pass; Effective = fail (no capacity dimension exists). **Stage: partially functional**.

## Question

Is subscription idempotent, are 0-day lag and 0 owner-hours real, can repeated calls double-charge 2,000¢ or invent a capacity limit, and do free alternatives stay reachable when the paid service is not subscribed?

## Evidence matrix

| Claim | Status | Source symbols (file:line) | Evidence class |
|---|---|---|---|
| Subscription idempotent | Holds — `hasActiveSubscription` → `ALREADY_ACTIVE` before any debit | `info-economy.ts#subscribe:413-498` (guard `:436-448`); `info-subscriptions.ts#hasActiveSubscription:138-147` | source-verified |
| Fee fixed, not caller-adjustable | Holds — `offer.costCents` from catalog; no caller price arg | `info-subscriptions.ts#SUBSCRIPTION_CATALOG:47-58`; `info-economy.ts:456-465,474-478` | source-verified |
| 0 owner-hours real | Holds for paid source; setup 0.25 h for weather_premium | `info-network.ts:126`; `info-subscriptions.ts:51`; `info-advice.ts:129-141,241-243` | source-verified |
| Duplicate 2,000¢ visit charge within same day/phase | Prevented only by content-hash idempotency (same args + callId/round); a different `callId`, `topic` or phase recharges | `dispatcher.ts#idempotencyKey:774-793`, `#invokeToolInternal:838-867` | source-verified |
| Capacity limit invented | **Does not hold** — no capacity gate anywhere in advice path; `MAX_SUBSCRIPTIONS = 12` is a per-farm record cap, not a provider capacity | `info-economy.ts#MAX_SUBSCRIPTIONS:98`, `:449-455` | source-verified |
| Free alternatives reachable without paid subscription | Holds — no-source report free; `extension_bulletin`/`neighbour_coffee` cost 0 | `info-advice.ts:84-102`; `info-network.ts:49-68` | source-verified |

## End-to-end trace

| Step | Detail | Symbol / location | Class |
|---|---|---|---|
| Public tool / schema | `subscribe(subscriptionId)` (schema exposes `subscriptionId` only); `get_advice(source)` | `info-economy.ts:405-412`; `input-schema-fallbacks.json#subscribe` | source-verified |
| Registration / availability | `subscribe` order 80, phase `*`; `get_advice` order 54, phase `*`; no prerequisites | `info-economy.ts:405-410`; `info-advice.ts:46-51` | source-verified |
| Handler | `subscriptionDefinition` → duplicate check → cap → cash check → owner-hour check → `createActiveSubscription` → `payCash` | `info-economy.ts:413-498` | source-verified |
| Engine mutation | `infoNetwork.subscriptionRecords` + `subscriptions` ids; cash debited 18,000¢; workedHours +0.25 | `info-economy.ts:479-490`; `info-common.ts#payCash:54-81` | source-verified |
| Scheduler / Night caller | None; subscription expiry checked lazily via absolute-day compare | `info-state.ts#infoNotExpired:212-221` | source-verified |
| Persisted state / invariants | subscriptions array bounded 32, non-empty strings; ledger cash == finance cash | `invariants-sensing-marketing-water.ts:556-573`; `invariants.ts:698-709` | source-verified |
| Observation / alert | `get_subscriptions` reports active records and catalogue; no expiry alert | `info-economy.ts:502-531` | source-verified |
| Ledger / NAV settlement | `payCash` posts professional_fees debit/cash credit; NAV via cash | `info-common.ts:61-80`; `scoring.ts:508` | source-verified |

## Findings

- **PWS-09 (Low)**: `subscribe` handler accepts `subscription`/`subscription_id`; provider schema exposes only `subscriptionId`.
- **PWS-16 (Low)**: paid reads are name-classified read-only at the dispatcher.
- What works (no finding): subscription idempotency, fixed engine-derived fee, free alternatives, 365-day expiry arithmetic across the year boundary.

Runtime: **not re-probed**; duplicate-charge behaviour is source-derived from the idempotency key construction, not from a dispatcher run.
