# Findings and fixes

Six findings: **0 Critical · 0 High · 0 Medium · 6 Low**. Every entry names an exact source symbol
and a positive and negative regression scenario. No source, test, catalog, config or `lat.md` file
was modified by this audit.

## PS-01 (Low) — Expiry transition is silent

- Evidence: `get_subscriptions` lists `activeSubscriptions(...)` only (`info-economy.ts:565-573`);
  no subscription alert exists (`observe-alerts.ts` has no subscription reference); the observe
  info slice publishes the catalogue with `enablingTool: 'subscribe'`
  (`src/farmbench/engine/observe.ts:3463-3470`).
- Impact: after expiry the feed vanishes from the status tool and the agent must infer it from a
  multiplier returning to 1.
- Fix: include an `expired` array (with expiry dates) in `get_subscriptions` and/or emit a
  bounded notice in `observeAlerts` naming `subscribe` within N days of expiry.
- Positive regression: a feed expiring tomorrow appears in an `expiring`/`expired` list with the
  `subscribe` enabling tool.
- Negative regression: an active feed is never listed as expired, and its multipliers stay < 1.

## PS-02 (Low) — Subscription invariant bounds but does not pin catalog terms

- Evidence: `assertSubscriptions` (`src/farmbench/engine/state/invariants-community.ts:284-320`)
  checks a known id, unique ids and numeric bounds (`costCents ≥ 0`, `0 ≤ noiseMultiplier ≤ 1`,
  `lagReductionDays ≤ 365`, `coveredSourceIds` is an array) but never compares them with
  `SUBSCRIPTION_CATALOG`, despite its comment claiming a forged cost would be caught (`281-284`).
- Impact: a tampered or migrated save can carry a near-zero noise multiplier or free cost and pass
  validation, changing the price of information silently.
- Fix: compare each record's `costCents`, `noiseMultiplier`, `lagReductionDays` and
  `coveredSourceIds` with `subscriptionDefinition(record.subscriptionId)`.
- Positive regression: a record with `noiseMultiplier: 0.01` fails the invariant.
- Negative regression: a record produced by `createActiveSubscription` passes.

## PS-03 (Low) — `noiseMultiplier` is accepted at the boundary and silently ignored

- Evidence: `noiseMultiplier` is in the broad validation key set (`input-schema-fallbacks.ts`
  `raw.all`), but is not declared on `subscribe`'s schema, so Ajv accepts it while
  `unsupportedToolArgs` only inspects declared keys (`runner/tool-validation.ts:157-183`); the
  handler never reads it (`info-economy.ts:461-467`).
- Impact: a caller can believe it tuned the feed's fidelity when nothing happened; no state changes.
- Fix: reject undeclared-but-known keys in `unsupportedToolArgs` (or add `noiseMultiplier` to the
  audited unsupported set for `subscribe`).
- Positive regression: `subscribe {subscriptionId:'market_news', noiseMultiplier:0.01}` is rejected
  with `unsupportedArgs`, or the value is echoed as ignored.
- Negative regression: a valid `subscribe` call still succeeds.

## PS-04 (Low) — Dead capacity constant

- Evidence: `MAX_SUBSCRIPTIONS = 12` (`info-economy.ts:112`, checked `499-505`) versus four catalog
  feeds and the invariant cap `SUBSCRIPTION_CATALOG.length` (`invariants-community.ts:288`).
- Impact: misleading limit; the handler cap can never bind, and a future catalog growth past 4
  would make the invariant reject a handler-legal state.
- Fix: derive both from `SUBSCRIPTION_CATALOG.length` (or a single exported constant).
- Positive regression: the invariant and handler use the same limit for a 5-feed catalog.
- Negative regression: duplicates of an active feed are still rejected by `ALREADY_ACTIVE`.

## PS-05 (Low) — `advisory_desk` fee-waiver benefit is vacuous

- Evidence: `advisory_desk` covers `farm_lender` and `equipment_dealer`
  (`info-subscriptions.ts:72-84`), both with `costCents: 0` (`info-network.ts:95-114`); the
  description promises waived visit fees.
- Impact: the most expensive feed (60,000¢) delivers only noise reduction; the economic result is
  not demonstrated.
- Fix (evidence or pricing): either add a genuinely priced covered source, or state in the
  description that the desk's value is fidelity only; a committed fixed-seed artifact would settle
  the economics.
- Positive regression: with `advisory_desk` active, a covered lender read reports the 0.55
  fidelity multiplier and `costCents: 0`; if a priced source is added to its coverage,
  `subscriptionWaiver: true` appears.
- Negative regression: an uncovered veterinarian read is still charged its full fee and fidelity 1.

## PS-06 (Low) — Purchase result and persisted expiry differ by one day

- Evidence: result `expiresAt: addInfoDays(current, offer.durationDays)` (`info-economy.ts:544`) vs
  record expiry `startedAt + durationDays - 1` (`info-subscriptions.ts:108-112`, inclusive by
  `infoNotExpired`).
- Impact: the agent sees one last-active day from `subscribe` and another from
  `get_subscriptions`.
- Fix: publish the record's `expiresYearIndex`/`expiresDay` in the result (or label the result day
  as the first inactive day).
- Positive regression: `subscribe`'s `expiresAt` equals the record expiry reported by
  `get_subscriptions`.
- Negative regression: a read on the reported last-active day still gets the benefit, and one day
  later does not.
