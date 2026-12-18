# Findings and fixes: prepaid information feeds

All current findings are `source-verified` static re-derivations. No test, dispatcher probe, check chain or live provider was run; runtime behaviour was **not re-probed**. Each finding names the exact current symbol, an exact fix, and a positive and negative regression scenario.

| ID | Severity | Finding | Primary symbol |
|---|---|---|---|
| PS-01 | Low | `advisory_desk` fee-waiver and lag benefits are vacuous; `coveredBySubscription` misreports free sources | `info-subscriptions.ts#SUBSCRIPTION_CATALOG`, `#advisedVisitCostCents`, `#advisedLagDays`; `info-advice.ts#get_advice` |
| PS-02 | Low | `MAX_SUBSCRIPTIONS` cap is unreachable after dedupe | `info-economy.ts#MAX_SUBSCRIPTIONS`, `#subscribe` |
| PS-03 | Medium | Expired subscription records are never swept; renewal hint exists only in `get_advice` | `info-subscriptions.ts#pruneExpiredSubscriptions`; `info-economy.ts#subscribe`; `observe.ts#buildObservation` |
| PS-04 | Low | Inclusive expiry day published without label; convention differs from sensors/imagery | `info-subscriptions.ts#createActiveSubscription`; `info-economy.ts#subscribe`; `info-sensors.ts#sensorCatalogExpiry` |
| PS-05 | Low | Full prepaid cost expensed at purchase with no unexpired-value NAV asset | `info-common.ts#payCash`; `info-economy.ts#subscribe`; `engine/scoring.ts` |
| PS-06 | Medium | Observation `noiseMultiplier` is a combined product, not per-read coverage-scoped fidelity | `observe.ts#buildObservation` (:4138-4141) |

---

## PS-01 (Low) — `advisory_desk` fee waiver and lag reduction are vacuous

**Where.** `src/farmbench/engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG` :72-84 (`advisory_desk` covers `farm_lender`, `equipment_dealer`, `lagReductionDays: 0`); `#advisedVisitCostCents` :176-186; `#advisedLagDays` :194-208; `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` :93-111 (both `costCents: 0`; `farm_lender` lag 2, `equipment_dealer` lag 0); `src/farmbench/tools/registry/info-advice.ts#get_advice` :362-378 (`coveredBySubscription` is derived from `advisedVisitCostCents === 0`, so it is `true` for both sources **with or without** the subscription).

**Why it matters.** The 60,000c feed's description promises "bundled lender, dealer and management advice" and the tool family advertises "may waive covered advice visit fees". Neither covered source has a fee to waive, and the feed publishes no lag reduction, so the two advertised economic benefits are zero. The readout still stamps `coveredBySubscription: true` on free sources, which can mislead an agent into valuing the bundle as a cost saver.

**Exact fix.** In `SUBSCRIPTION_CATALOG.advisory_desk`, either (a) remove the fee-waiver implication and set `description` to state that the benefit is fidelity/conflict disclosure only, and make `get_advice`'s `coveredBySubscription` mean "a covering subscription exists" via `hasActiveSubscription`-style coverage on `subscription.coveredSourceIds` rather than a zero-fee test; or (b) give the covered sources non-zero `costCents`/`lagDays` consistent with a paid desk and keep the waiver. Update `info-advice.ts#get_advice` `sources` projection :371-378 to use the catalog coverage list, not `advisedVisitCostCents === 0`.

**Positive regression.** With `advisory_desk` active, `get_advice(source='farm_lender')` reports `costCents` strictly less than without it (or, if choice (a), reports `coveredBySubscription: true` with `subscriptionWaiver: false` and a description that promises only fidelity), and `observationFidelity` is 0.55.

**Negative regression.** With no subscription, `farm_lender` and `equipment_dealer` report `coveredBySubscription: false` and unchanged `costCents`/`lagDays`; no `professional_fees` posting is created for them.

---

## PS-02 (Low) — `MAX_SUBSCRIPTIONS` cap is unreachable

**Where.** `src/farmbench/tools/registry/info-economy.ts#MAX_SUBSCRIPTIONS` :112 = `SUBSCRIPTION_CATALOG.length` (4); used only at :528 (`retained.length + 1 > MAX_SUBSCRIPTIONS`). `hasActiveSubscription` (:516) rejects a second active record with the same id, and `assertSubscriptions` (`invariants-community.ts#assertSubscriptions` :300-304) caps records at catalog length with unique ids.

**Why it matters.** The cap can never be reached: after pruning, at most four distinct catalog ids can be active, and the fifth `subscribe` is either `ALREADY_ACTIVE` (same id) or impossible (no fifth id). `LIMIT_REACHED` is dead code, so the advertised "catalog bounds the count" guard gives no protection beyond dedupe.

**Exact fix.** Either remove `MAX_SUBSCRIPTIONS` and its branch, or make it a real, independently meaningful bound (e.g. `MAX_ACTIVE_SUBSCRIPTIONS = 3`) with a published constant and a `get_subscriptions` readout of `limit`/`active`; if the catalog-size cap is intentional, document it as a structural invariant enforced by `assertSubscriptions` and delete the unreachable handler branch.

**Positive regression.** With a real cap of N < 4, buying N distinct feeds succeeds and the N+1-th distinct feed returns `LIMIT_REACHED` with `limit: N` and no cash posting.

**Negative regression.** Re-buying an already active feed returns `ALREADY_ACTIVE` (not `LIMIT_REACHED`) and leaves cash unchanged; with the cap removed, four distinct active feeds all succeed and the invariant still accepts the state.

---

## PS-03 (Medium) — expired records persist with no sweep and no observation-level renewal cue

**Where.** `src/farmbench/engine/info-subscriptions.ts#pruneExpiredSubscriptions` :142-147 (an alias of `activeSubscriptions`); its **only** caller is `src/farmbench/tools/registry/info-economy.ts#subscribe` :511-514. Repo-wide search finds no Night or tick caller for `subscriptionRecords`. `src/farmbench/engine/info-advice.ts#get_advice` :408-431 publishes `expiredSubscriptionIds` / `inactiveOfferId` / `enablingTool: 'subscribe'` only on the free-read path. `src/farmbench/engine/observe-alerts.ts` has no subscription branch; `src/farmbench/engine/observe.ts#buildObservation` :4137-4144 publishes only active ids.

**Why it matters.** Benefits correctly stop at expiry (`infoNotExpired` filtering everywhere), but expired records and the stale `subscriptions` id list remain in persisted state indefinitely. An agent reading only `get_subscriptions` or the observation sees no expired feed and no renewal prompt; it must call `get_advice` with no `sourceId` to discover the enabling tool. This is hidden state and material agent friction at the exact stage the prompt asks about (expiry with a visible enabling tool).

**Exact fix.** Call `pruneExpiredSubscriptions` from the Night/info sweep (e.g. alongside `advanceSensorDriftNight` in the info Night pass) and persist the pruned `subscriptionRecords`/`subscriptions`; additionally add a `subscriptionAlerts` reader in `info-state.ts` (mirroring `adviceAlerts`, `ADVICE_FRESHNESS_WARNING_DAYS`) that emits one `SUBSCRIPTION_EXPIRED` alert per expired id naming `enablingTool: 'subscribe'`, and attach it to `buildObservation` and `get_subscriptions`. Keep `get_advice`'s existing block as a second surface.

**Positive regression.** On the first day after expiry, `get_subscriptions` and `observation.alerts` both show the expired id with `enablingTool: 'subscribe'`, and the Night sweep leaves `subscriptionRecords` containing only active feeds.

**Negative regression.** A still-active feed produces no expiry alert; repurchase of the expired id succeeds once and subsequent identical calls return `ALREADY_ACTIVE`, with no duplicate ledger posting.

---

## PS-04 (Low) — inclusive expiry day published without label; cross-artifact convention drift

**Where.** `src/farmbench/engine/info-subscriptions.ts#createActiveSubscription` :108-112 stores `expires = addInfoDays(startedAt, durationDays - 1)`; `src/farmbench/tools/registry/info-economy.ts#subscribe` :573-577 returns `expiresAt: { yearIndex, day }` with an internal comment "inclusive expiry" but no published field; `ActiveSubscription` (`info-state.ts`) carries no `durationDays` or `inclusive` marker. `src/farmbench/engine/info-sensors.ts#sensorCatalogExpiry` :115-123 uses `addInfoDays(installedAt, lifetimeDays)`, and imagery uses `+ revisitDays`, all read by inclusive `infoNotExpired` (`info-state.ts#infoNotExpired` :337-345).

**Why it matters.** A 365-day feed bought on day 1 publishes an expiry of day 365. Without an `inclusive` label, an agent can read that as "valid through day 364" (364 days), and the same word means different day arithmetic across subscriptions, sensors and imagery. The benefit withdrawal itself has no off-by-one; this is publication/documentation drift.

**Exact fix.** Add `inclusiveExpiry: true` and `durationDays` to the `subscribe` response (and optionally to `ActiveSubscription` via `subscriptionDefinition`), and state in the `get_subscriptions` description that `expiresAt` is the last valid day; align sensors and imagery to the same `-1` convention or publish their inclusivity explicitly.

**Positive regression.** A day-1 year-0 purchase returns `durationDays: 365`, `expiresAt: {0,365}`, `inclusiveExpiry: true`, and a `get_advice` read on day 365 still receives the benefit while day 366 does not.

**Negative regression.** A forged record with `expiresDay` outside 1..365 or negative `expiresYearIndex` is rejected by `assertSubscriptions`; no artifact publishes a 366-day term for a 365-day feed.

---

## PS-05 (Low) — prepaid term is expensed in full with no unexpired-value asset

**Where.** `src/farmbench/tools/registry/info-economy.ts#subscribe` :554-558 calls `src/farmbench/tools/registry/info-common.ts#payCash` :55-82, which debits `professional_fees` and credits `cash` for the full `offer.costCents`; `src/farmbench/engine/scoring.ts#computeNav` / `#computeDetailedNav` have no subscription or prepaid-info bucket (repo-wide search finds no subscription asset field).

**Why it matters.** A 365-day service bought on day 1 immediately reduces NAV by 18,000–60,000c even though 364 days of service remain. This understates holding NAV and offers no recovery on an early exit. It does not mint money and is not a core-loop blocker, hence Low; it is an accounting/economic observation, not a runtime claim.

**Exact fix.** Post the purchase as a `prepaid_expenses` debit / `cash` credit and add a `subscriptionPrepaidCents` NAV bucket that amortises the remaining term over `durationDays` using `expiresYearIndex`/`expiresDay` and `clockAtTick`, zeroing on expiry; reuse `engine/lender.ts#prepaidInputsCents` style handling so the legacy account remains consistent. Alternatively document explicitly that information services are consumed as an immediate expense in this economy and drop the "prepaid" wording.

**Positive regression.** Buying a 365-day feed on day 1 leaves 364/365 of its cost in the prepaid NAV bucket; after 365 days the bucket is zero and the feed no longer benefits advice.

**Negative regression.** A failed or duplicate purchase posts no `prepaid_expenses` entry; NAV reconciliation still sums to `computeNav` with no double count.

---

## PS-06 (Medium) — observation `noiseMultiplier` is not per-read coverage-scoped fidelity

**Where.** `src/farmbench/engine/observe.ts#buildObservation` :4138-4141 sets `noiseMultiplier: subscriptionNoiseMultiplier(infoNetwork.subscriptionRecords, current)` with no `kinds` filter — the product over **all** active feeds. By contrast `src/farmbench/tools/registry/info-advice.ts#get_advice` :551-556 uses `adviceSubscriptionMultiplier(records, source.kind, current, source.id)`, which counts only feeds covering that source. `get_subscriptions` (`info-economy.ts#get_subscriptions` :604-619) labels its own headline "combined catalog multiplier (not per-source)" and publishes `sourceNoiseMultipliers`, but the observation carries no such note.

**Why it matters.** This is exactly the "generic discount flag vs source-bound entity" distinction the prompt tests. An agent reading the observation sees a multiplier that no single `get_advice` read receives; for example, `market_news + agronomy_service + advisory_desk` displays 0.65×0.65×0.55 ≈ 0.2324, while a `market_analyst` read actually uses 0.65. The number is an advisory projection (`settlementInput: false`), so it cannot corrupt settlement, but it materially misleads purchase decisions.

**Exact fix.** In `buildObservation`'s info view, rename the field to `combinedCatalogNoiseMultiplier`, add `noiseMultiplierNote: 'product over all active feeds; not the per-read fidelity'` (mirroring `get_subscriptions`), and add `noiseMultiplierBySourceId` built with `adviceSubscriptionMultiplier` over `PUBLISHED_ADVICE_SOURCES`. Keep `projectedFields` and the `ADVISORY_PROJECTION_BASIS` label in sync.

**Positive regression.** With only `market_news` active, the observation shows `combinedCatalogNoiseMultiplier: 0.65` and `noiseMultiplierBySourceId.market_analyst: 0.65`, while other sources stay 1.

**Negative regression.** With all four feeds active, no single source reports the combined product; every `get_advice` `observationFidelity` matches the observation's per-source value, and the observation remains `settlementInput: false`.

---

## Resolved since prior audit

Re-checked against current source; **not** open findings:

1. `pruneExpiredSubscriptions` (`info-subscriptions.ts#pruneExpiredSubscriptions`, :142) is now an explicit exported reader and is called by `subscribe` (`info-economy.ts:511`). (Prompt-listed resolved item.)
2. `hasActiveSubscription` (`info-subscriptions.ts#hasActiveSubscription`, :150) is the dedupe authority for an identical active feed (`info-economy.ts:516`). (Prompt-listed resolved item.)
3. `publishedSensorNoiseMultiplier` (`info-sensors.ts#publishedSensorNoiseMultiplier`, :101) is the shared published band. (Prompt-listed resolved item.)
4. **Prior Low "invariant not pinning catalog terms"** — `invariants-community.ts#assertSubscriptions` :328-339 compares kind, cost, multiplier, lag reduction and covered-source set to `subscriptionDefinition`, and is called from `invariants.ts#assertStateInvariants` :196.
5. **Prior Low "ignored `noiseMultiplier`"** — `subscribe` explicitly refuses caller `noiseMultiplier`/`noise_multiplier` with `VALIDATION_ERROR` (`info-economy.ts:477-489`); the committed `subscribe` provider schema omits it (`docs/reference/tools/observe-6.json`, `committed-artifact`), and `get_advice` uses a closed hand-written schema.
6. **Older `sensor/prepaid-subscription-feeds` F-02 "coverage is source-id only"** — current catalog publishes exact `coveredSourceIds` in `get_subscriptions`, the observation and `get_advice`, so source-id scoping is disclosed rather than hidden. Kept as a deliberate design boundary, not a defect.
7. Caller-declared feed id / coverage — resolved by catalog-only lookup (`subscriptionDefinition`) and closed schemas; no handler reads a caller coverage list.

Four of the six prompt-listed Low caveats remain open: silent expiry transition (PS-03), dead `MAX_SUBSCRIPTIONS` (PS-02), vacuous `advisory_desk` fee waiver (PS-01), and unlabelled/off-by-one expiry publication (PS-04). Prepaid valuation (PS-05) and the combined-noise observation (PS-06) are additional current source findings.
