# Stage 2 — Purchase and term

`createActiveSubscription` builds one bounded record with a catalog-derived term, `subscribe` posts
one cash expense, and a duplicate purchase fails non-destructively with `ALREADY_ACTIVE`.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Record builder | `createActiveSubscription` `info-subscriptions.ts:103-124`: `expires = startedAt + (durationDays - 1)`, so the inclusive term is exactly 365 days | source-verified |
| Identity | record key is `subscriptionId`; at most one active per feed (`hasActiveSubscription` `info-subscriptions.ts:150-158`) and the invariant enforces unique ids (`state/invariants-community.ts:286-320`) | source-verified |
| Expiry recorded | `expiresYearIndex`/`expiresDay` on the record and `expiresAt` in the result (`info-economy.ts:544`) | source-verified |
| One cash posting | `payCash(offer.costCents, 'Information subscription: ...')` (`info-economy.ts:525-529`) → one debit/credit ledger pair (`info-common.ts:55-82`) | source-verified |
| Price authority | `offer.costCents` from the catalog; no caller price is read (`info-economy.ts:467-479`) | source-verified |
| Duplicate fails safely | `hasActiveSubscription` → `ALREADY_ACTIVE` before any mutation (`info-economy.ts:486-498`) | source-verified |
| Expired records pruned | `pruneExpiredSubscriptions` (`info-subscriptions.ts:142-147`) called at `info-economy.ts:480-485`, retained on success | source-verified |
| Cash/hours errors | `INSUFFICIENT_FUNDS` (`506-516`), `NO_OPERATOR` (`517-520`, `ownerHoursError` `116-131`) | source-verified |
| Setup hours | `addOwnerHours(paid, offer.setupOwnerHours)` (`532`) | source-verified |
| Persistence | `subscriptions` string array and `subscriptionRecords` both written (`531-540`); invariant `assertSubscriptions` (`invariants-community.ts:284-320`) | source-verified |

## Trace

- Public action: `subscribe {subscriptionId:'market_news'}`.
- Handler: `info-economy.ts:458-548`.
- Engine mutation: `subscriptionRecords` (and legacy `subscriptions`), owner hours, ledger.
- Scheduler/Night: none; expiry is evaluated on read.
- Persisted state/invariants: `extendedSystems.infoNetwork.subscriptionRecords`.
- Observation: `subscription` record and `expiresAt` in the result; `get_subscriptions` active list.
- Ledger/NAV: cash expense once; no NAV asset is recorded for a prepaid information service
  (prepaid expense bucket does not consume subscriptions).
- Evidence: source-verified.

## Findings

- **PS-02 (Low):** `assertSubscriptions` claims a forged cost or benefit band would be caught
  (`invariants-community.ts:281-284`), but it only bounds `costCents ≥ 0`,
  `0 ≤ noiseMultiplier ≤ 1` and `lagReductionDays ≤ 365` (`291-315`); it never pins them to the
  catalog row. A persisted record with `noiseMultiplier: 0.01` or `costCents: 0` passes.
- **PS-06 (Low):** the result's `expiresAt` is `start + durationDays` (`info-economy.ts:544`) while the persisted record expires at `start + durationDays - 1` because expiry is inclusive (`info-subscriptions.ts:108-112`); `get_subscriptions` therefore reports a different last-active day than the purchase result. Record expiry is the authority (`infoNotExpired` `info-state.ts`).
- **PS-03 (Low):** `noiseMultiplier` is part of the broad boundary key set (`ALL_TOOL_ARG_KEYS`,
  `input-schema-fallbacks.ts`) but is not declared on `subscribe`'s schema, so
  `subscribe {..., noiseMultiplier: 0.01}` validates and is then silently ignored by the handler and
  by `unsupportedToolArgs` (which only inspects declared keys, `runner/tool-validation.ts:157-183`).

## Verdict

**Fully functional.** Purchase, term, expiry, duplicate handling and single cash posting all work;
the two Low gaps concern state tampering and ignored-argument hygiene rather than the purchase loop.
