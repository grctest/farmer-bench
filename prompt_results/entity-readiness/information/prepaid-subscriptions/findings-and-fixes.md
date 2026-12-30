# Findings and fixes

Re-derived on 2026-12-29 from the current tree. All findings are
`source-verified`; runtime behavior was not re-probed.

## Summary

| ID | Severity | Stage | Finding |
|---|---|---|---|
| F-01 | Medium | 3 | `get_advice` mislabels every free advice source as subscription-covered |
| F-02 | Low | 5 | Subscription expiry is silent; no notice/alert and `get_subscriptions` hides expired records |
| F-03 | Low | 5 | `assertSubscriptions` does not pin `startedAt`/expiry to catalog term |
| F-04 | Low | 2 | `MAX_SUBSCRIPTIONS` guard is unreachable through the public surface |
| F-05 | Low | 3 | `advisory_desk` fee waiver is vacuous (both covered sources are already 0¢) |
| F-06 | Low | 3 | Combined/marginal noise expectations ignore coverage scoping |
| F-07 | Low | 2 | Cancel publishes expiry = today while inclusive expiry keeps benefit active today |
| F-08 | Low | 4 | Observation recomputes historical read lag/cost from current subscriptions |

No Critical or High findings were found. The purchased-feed core loop
(catalog → purchase → coverage-scoped fidelity/lag/fee → expiry) is wired end
to end in source; the remaining gaps are observation/invariant quality.

---

## F-01 — Medium: `coveredBySubscription` is true for free sources without any subscription

**Where.** `src/farmbench/tools/registry/info-advice.ts:403`
(`get_advice` handler).

**Evidence (`source-verified`).** `coveredBySubscription` is computed as
`advisedVisitCostCents(source.id, source.costCents, info.subscriptionRecords, current) === 0`.
`advisedVisitCostCents` returns `sourceCostCents` when uncovered, so any
zero-cost source (`neighbour_coffee`, `extension_bulletin`, `farm_lender`,
`equipment_dealer`) reports `coveredBySubscription: true` even when
`subscriptionRecords` is empty.

**Fix.** In `info-advice.ts#get_advice` compute coverage from the coverage
authority, e.g. `activeSubscriptions(info.subscriptionRecords, current).some(s => s.coveredSourceIds.includes(source.id))`
(or export a `subscriptionCoversSource` helper from
`info-subscriptions.ts`). Leave `advisedVisitCostCents` unchanged for the
money path.

**Positive regression.** On a state with zero subscriptions, the `sources`
array of `get_advice` reports `coveredBySubscription: false` for all eight
sources; after `subscribe({subscriptionId:'market_news'})`, only
`market_analyst` reports `true`.

**Negative regression.** With `weather_premium` active, `market_analyst`
still reports `coveredBySubscription: false`; a farm with no subscriptions
never reports a paid source as covered.

---

## F-02 — Low: silent expiry transition and hidden expired records

**Where.** `src/farmbench/tools/registry/info-economy.ts:680`
(`get_subscriptions` returns only `activeSubscriptions`),
`src/farmbench/engine/observe-alerts.ts` (no subscription alert),
`src/farmbench/engine/observe.ts:5660` (only active ids).

**Evidence (`source-verified`).** `get_sensors` publishes an `expired` list
(`info-economy.ts:440`); `get_subscriptions` has no equivalent. When the
expiry day passes, all benefits silently drop; the only expiry hint is in the
no-source `get_advice` branch (`info-advice.ts:442-462`), which an agent that
calls `get_advice` with a source will not see.

**Fix.** Add an `expired` list (matching `get_sensors`) to `get_subscriptions`
and an expired-subscription notice in `observe-alerts.ts`/`buildObservation`
with `enablingTool: 'subscribe'` and the offer id.

**Positive regression.** A record expiring on day `d` appears in the
`expired` list of `get_subscriptions` on day `d+1` and produces one alert
naming `subscribe`.

**Negative regression.** A record expiring today (inclusive) is still listed
as active and produces no expiry alert.

---

## F-03 — Low: invariant does not pin term length or `startedAt`

**Where.** `src/farmbench/engine/state/invariants-community.ts:300`
(`assertSubscriptions`).

**Evidence (`source-verified`).** The check pins `kind`, `costCents`,
`noiseMultiplier`, `lagReductionDays` and `coveredSourceIds` to the catalog,
but never validates `record.startedAt` or that the persisted expiry equals
`addInfoDays(record.startedAt, offer.durationDays - 1)`.

**Fix.** In `assertSubscriptions`, validate `startedAt` with the same
InfoDate bounds used for expiry and assert
`addInfoDays(startedAt, offer.durationDays - 1)` equals
`{ expiresYearIndex, expiresDay }`.

**Positive regression.** A record created with
`createActiveSubscription` validates cleanly.

**Negative regression.** A record whose `expiresYearIndex`/`expiresDay` is
pushed one year later (or whose `startedAt` is moved) throws
`does not match the catalog`.

---

## F-04 — Low: dead `MAX_SUBSCRIPTIONS` guard

**Where.** `src/farmbench/tools/registry/info-economy.ts:112,609`.

**Evidence (`source-verified`).** `MAX_SUBSCRIPTIONS` is set to
`SUBSCRIPTION_CATALOG.length` (4). `hasActiveSubscription` already returns
`ALREADY_ACTIVE` for any catalog id already active, so `retained.length` can
never exceed 4, and the `retained.length + 1 > 4` branch can only be reached
from a state that already violates the catalog uniqueness invariant (the test
`tests/subscription-cap.test.ts:110` fabricates 12 records to reach it).

**Fix.** Either remove the guard as unreachable or make it a positive
invariant on `retained.length < MAX_SUBSCRIPTIONS` and document that the
catalog size is the cap.

**Positive regression.** Purchasing all four feeds yields four active records
and no cap error; the per-id `ALREADY_ACTIVE` response is the only rejection.

**Negative regression.** Attempting the same id twice on the same day returns
`ALREADY_ACTIVE`, not a new record or ledger entry.

---

## F-05 — Low: `advisory_desk` fee waiver is vacuous

**Where.** `src/farmbench/engine/info-subscriptions.ts:69-80`
(`advisory_desk.coveredSourceIds`) vs
`src/farmbench/engine/info-network.ts:93,103` (`farm_lender` and
`equipment_dealer` both `costCents: 0`).

**Evidence (`source-verified`).** Both covered sources already cost 0¢, so
`advisedVisitCostCents` returns 0 with or without the subscription. The feed
still buys noise reduction (0.55) on those two sources, but its advertised
"waives visit fees" benefit is unobservable.

**Fix.** Either price the covered lender/dealer sources above zero so the
waiver is meaningful, or make `advisory_desk`'s description and catalog
`coveredSourceIds` benefit explicitly fidelity-only and update
`lat.md/information-programs.md#Sensors and subscriptions`.

**Positive regression.** Buying `advisory_desk` changes the published
`costCents` for at least one covered source from its non-zero baseline to 0,
and `subscriptionWaiver` is true only for that run.

**Negative regression.** Without `advisory_desk`, the covered sources publish
their non-zero baseline cost.

---

## F-06 — Low: combined noise projection misstates marginal offer benefit

**Where.** `src/farmbench/engine/observe.ts:5704-5721`
(`availableSubscriptions` projection) and
`src/farmbench/tools/registry/info-economy.ts:685`
(`get_subscriptions.noiseMultiplier`).

**Evidence (`source-verified`).** `expectedNoiseMultiplier` multiplies the
combined `subscriptionNoiseMultiplier` by the offer's multiplier. Because
per-source fidelity is coverage-scoped, a weather feed's 0.6 does not stack
with a market feed's 0.65 on any one source; the projected 0.39 is not a real
per-read bound.

**Fix.** Compute the projection per offer as the multiplier on its covered
sources after the offer, or remove `expectedNoiseMultiplier` and point to
`sourceNoiseMultipliers`.

**Positive regression.** With `weather_premium` active, the `market_news`
offer's expected multiplier for `market_analyst` is 0.65 (0.39 is not shown);
with no feeds active, each offer displays its catalog multiplier.

**Negative regression.** An unrelated offer does not change a source's
published `sourceNoiseMultipliers`.

---

## F-07 — Low: cancel expiry is off by one under inclusive expiry

**Where.** `src/farmbench/tools/registry/info-economy.ts:543-567`
(cancel branch writes `expiresDay = currentDate.day`), versus
`src/farmbench/engine/info-state.ts:342` (`infoNotExpired` inclusive).

**Evidence (`source-verified`).** Cancelling sets the persisted expiry to the
current day. Because `infoNotExpired` treats expiry-today as active, the feed
continues to waive fees and tighten fidelity for the rest of that day while
the response publishes `expiresAt: currentDate` and `cancelled: true`.

**Fix.** On cancel, persist the expiry as the previous day (using
`offsetInfoDays(current, -1)`) or document and publish that cancellation takes
effect at end of day, with a matching `effectiveFrom`.

**Positive regression.** After cancelling on day `d`, `get_subscriptions`
returns no active record on day `d` and `advisedVisitCostCents` returns the
catalog fee.

**Negative regression.** Cancelling a record that expired yesterday returns
`PRECONDITION_FAILED` and posts no ledger entry.

---

## F-08 — Low: historical read lag/cost recomputed from current subscriptions

**Where.** `src/farmbench/engine/observe.ts:5789-5800` (adviceReads projection)
and `src/farmbench/engine/info-state.ts#AdviceRead` (no persisted
charged/delivered fields).

**Evidence (`source-verified`).** `deliveredLagDays` and `chargedCostCents`
call `advisedLagDays`/`advisedVisitCostCents` with the *current*
`subscriptionRecords`. A read purchased while covered changes its published
historical cost/lag once the subscription expires.

**Fix.** Persist `chargedCostCents` and `deliveredLagDays` on `AdviceRead`
when the read is recorded, and project the persisted values.

**Positive regression.** A read purchased under `weather_premium` reports
`chargedCostCents: 0` after the subscription expires.

**Negative regression.** A read purchased without coverage reports its full
`publishedCostCents` even if a subscription is bought later.

---

## Prior-report reconciliation

The previous audit snapshot listed six Low items (silent expiry, invariant not
pinning catalog terms, ignored `noiseMultiplier`, dead `MAX_SUBSCRIPTIONS`,
vacuous `advisory_desk` waiver, off-by-one expiry publication). This pass
confirms those patterns in current source (F-02, F-03, F-04, F-05, F-07, plus
F-06 for the projection) and adds two observation defects found on re-derivation
(F-01, F-08). The explicitly resolved items — `pruneExpiredSubscriptions`,
`hasActiveSubscription`, `publishedSensorNoiseMultiplier` — are present and
live in the current tree and are not re-reported as open.

