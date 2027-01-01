# Findings and fixes

Severity-ranked findings for the subscription-timeliness lens, re-derived on
2026-12-28 from the current tree at fixed seed `1`. Each finding cites either a
file/symbol pair with its live caller chain or a seed-1 dispatcher probe.

| ID | Severity | Summary |
|---|---|---|
| F-01 | High | Weather advice requests fail `assertAdviceState`; `weather_premium` can never deliver an advice reading |
| F-02 | Medium | Fresh `buildObservation` omits the `info` slice and subscription catalogue |
| F-03 | Medium | `get_advice` labels free sources `coveredBySubscription: true` with no subscription |
| F-04 | Medium | Retained advice reads retroactively report wrong `chargedCostCents` / `deliveredLagDays` |
| F-05 | Medium | `advisory_desk` waives fees on two already-free sources and gives no lag reduction |
| F-06 | Low | `get_info_network` / `get_subscriptions` catalogues omit `enablingTool: 'subscribe'` |
| F-07 | Low | Lag reduction exists for only 2 of 4 subscription offers |

---

## F-01 (High) — Weather advice is rejected by the state invariant

**Symptom.** `get_advice` on every weather topic with
`source: 'paid_weather_service'` returns `VALIDATION_ERROR` /
`INVARIANT_VIOLATION: "weather advice request is invalid"`, with and without
`weather_premium`.

**Evidence.**

- Seed-1 dispatcher probe (`probes/probe-subscription-variants.seed1.out`):
  `weatherWithoutSubscription.adviceCode` and
  `weatherWithSubscription.adviceCode` are both `VALIDATION_ERROR` with
  `reason: 'INVARIANT_VIOLATION'`, `message: 'weather advice request is
  invalid'` for topics `frost` and `weather` (the same was observed for
  `storm`, `heat`, `cold`).
- Handler: `src/farmbench/tools/registry/info-advice.ts:714–733` creates a
  `weatherSignalRequests` record for `paid_weather_service`.
- Invariant: `src/farmbench/engine/state/invariants-extra.ts:1709–1722`
  validates every `weatherSignalRequests` entry with
  `pendingAdviceRequestInvalid` (`invariants-extra.ts:1639–1655`), whose first
  check is `!isAdviceTopic(request.topic)` (`invariants-extra.ts:1644`).
- `isAdviceTopic` (`src/farmbench/engine/market-advice.ts:33–49`) contains only
  the market topics (`price`, `yield`, `basis`, `hta`, `options`,
  `supply_shock`, `buyer_reputation`) — never `weather`, `heat`, `cold`,
  `storm`, `frost`.
- The dispatcher runs `assertStateInvariants(nextState)`
  (`src/farmbench/runner/dispatcher.ts:1660`) after the handler, so the state
  is rejected and the read is not delivered.

**Impact.** `weather_premium` (18,000c) covers only `paid_weather_service`; its
subscription fidelity and fee waiver can never reach a paid advice reading.
The only live effect left is `get_weather_forecast` band detail. The
`storm`/`frost` work-order gate (`registry-work-orders.ts:1033–1160`) cannot
be fed by the subscription.

**Fix.**

1. In `src/farmbench/engine/state/invariants-extra.ts`, validate weather
   requests with a weather-aware predicate rather than `isAdviceTopic`:
   export a shared `isWeatherAdviceTopic` from `info-network.ts` (or
   `market-advice.ts`) and use
   `isAdviceTopic(request.topic) || isWeatherAdviceTopic(request.topic)` in
   `pendingAdviceRequestInvalid` (or a separate `weatherRequestInvalid`).
2. Mirror the same predicate in `advanceAdviceNight`
   (`market-advice.ts:463–474`), where `isAdviceTopic` currently partitions
   market vs weather delivery.
3. Add a dispatcher regression test that calls
   `get_advice({source:'paid_weather_service', topic:'weather'})` and asserts
   `code === 'OK'` and a delivered `weatherSignalRequests` record passes
   `assertStateInvariants`.

**Verification.** After the fix, re-run
`probes/probe-subscription-variants.seed1.ts`; the `adviceCode` should be
`OK`, and the `weatherWithSubscription` case should show a lower
`observationFidelity` and `costCents: 0` relative to the control.

---

## F-02 (Medium) — Fresh observation omits subscriptions and the `subscribe` tool

**Symptom.** On a fresh seed-1 run, `get_observation` has no `info` slice, its
`catalogues` expose sensors but no subscriptions, and no `opportunities` row
points at `subscribe`.

**Evidence.**

- `probes/probe-subscription-metadata.seed1.out` → `freshObservation`:
  `infoPresent: false`, `infoKeys: []`,
  `hasSubscriptionCatalogue: false`,
  `opportunitiesMentioningSubscription: []`.
- Source: `src/farmbench/engine/observe.ts:5632` computes
  `const infoNetwork = state.extendedSystems?.infoNetwork;` and only builds
  `infoView` when it is defined; `observe.ts:6017` attaches it conditionally.
  On a fresh run `extendedSystems.infoNetwork` is `undefined`.

**Impact.** `buildObservation` — the primary orientation surface — does not
show the subscription market until the agent performs a state-writing info
action. The contract in `lat.md/information-programs.md#Sensors and
subscriptions` says the `info` slice labels the combined multiplier and reads;
that only happens after the fact.

**Fix.**

1. In `src/farmbench/engine/observe.ts` build a default info view when
   `infoNetwork` is undefined (e.g.,
   `const infoNetwork = state.extendedSystems?.infoNetwork ?? { rumours: 0 };`)
   or make the `infoView` ternary return the catalogue-only branch with
   `noiseMultiplier: 1`, `subscriptionIds: []`, `coveredSourceIds: []` and
   `availableSubscriptions` (each with `enablingTool: 'subscribe'`).
2. Optionally add a subscriptions entry to the observation `catalogues`
   beside `sensors` so the market is visible on the same surface.
3. Add a regression test asserting the first `get_observation` of a new run
   contains `info.availableSubscriptions` with `enablingTool: 'subscribe'`.

---

## F-03 (Medium) — Free sources are reported as subscription-covered

**Symptom.** `get_advice` with no `source` lists every `0c` source as
`coveredBySubscription: true` even with no active subscription.

**Evidence.**

- `probes/probe-subscription-metadata.seed1.out` → `freeSourceCoverage`:
  `neighbour_coffee` (`0`), `extension_bulletin` (`0`), `farm_lender` (`0`)
  and `equipment_dealer` (`0`) are all `coveredBySubscription: true` while
  `crop_consultant` (`15000`) is `false`.
- Source: `src/farmbench/tools/registry/info-advice.ts:404–410` computes
  `coveredBySubscription: advisedVisitCostCents(source.id, source.costCents,
  info.subscriptionRecords, current) === 0`. Free sources always evaluate to
  `0` regardless of subscriptions.

**Impact.** An agent reading `sources` cannot tell which free sources a paid
subscription would cover (e.g., `farm_lender` on `advisory_desk`).

**Fix.**

1. Add a coverage predicate to
   `src/farmbench/engine/info-subscriptions.ts`, e.g.
   `isSourceCoveredBySubscription(subscriptions, current, sourceId): boolean`,
   which checks `activeSubscriptions(...).some(s => s.coveredSourceIds.includes(sourceId))`.
2. In `info-advice.ts:404–410`, use that predicate for
   `coveredBySubscription` instead of testing `advisedVisitCostCents(...) === 0`.
3. Add a unit test asserting all four free sources are
   `coveredBySubscription: false` with no active subscription.

---

## F-04 (Medium) — Retained reads are rewritten by later subscriptions

**Symptom.** After an uncovered `50,000c`/lag-1 visit, buying `market_news`
makes the retained read display `chargedCostCents: 0` and
`deliveredLagDays: 0`, although the visit actually charged `50,000c` and the
signal was due with lag 1.

**Evidence.**

- `probes/probe-subscription-metadata.seed1.out` → `retroactiveRead`:
  `askCostCents: 50000`, `askLagDays: 1`, `cashAfterVisit: 9950000`;
  `readAfterSubscribe: { chargedCostCents: 0, deliveredLagDays: 0, lagDays: 1,
  costCents: 50000 }`.
- Source: `src/farmbench/engine/observe.ts:5789–5800` recomputes
  `deliveredLagDays: advisedLagDays(terms.lagDays,
  infoNetwork.subscriptionRecords, current, read.sourceId)` and
  `chargedCostCents: advisedVisitCostCents(read.sourceId, terms.costCents,
  infoNetwork.subscriptionRecords, current)` from the current subscription
  records. `AdviceRead` does not persist the actual charged cost/lag.

**Impact.** Audit history is not stable: an agent cannot tell what was
actually paid or how long the read took after buying a subscription.

**Fix.**

1. Add `chargedCostCents` and `deliveredLagDays` (read-time values) to the
   `AdviceRead` type in `src/farmbench/engine/info-state.ts` and set them in
   `info-advice.ts` when the read is created (before the request settles,
   using the computed `visitCostCents` and `lagDays`).
2. In `observe.ts:5789–5800`, surface the persisted
   `chargedCostCents` / `deliveredLagDays` instead of recomputing from current
   subscriptions; keep the current-state values under a clearly named field
   (e.g., `currentCoveredLagDays`) if still useful.
3. Add a regression test that subscribes after a paid read and asserts the
   retained read keeps the original charge and lag.

---

## F-05 (Medium) — `advisory_desk` fee waiver is vacuous

**Symptom.** `advisory_desk` (60,000c) covers `farm_lender` and
`equipment_dealer`, both of which already charge `0c` per visit and have
`lagReductionDays: 0`; the purchase only lowers noise (`0.55×`).

**Evidence.**

- `src/farmbench/engine/info-subscriptions.ts` `SUBSCRIPTION_CATALOG`:
  `advisory_desk.costCents = 60_000`, `coveredSourceIds = ['farm_lender',
  'equipment_dealer']`, `lagReductionDays = 0`.
- `src/farmbench/engine/info-network.ts` `PUBLISHED_ADVICE_SOURCES`: both
  sources have `costCents: 0`; `farm_lender` has `lagDays: 2` and
  `equipment_dealer` `lagDays: 0`.
- `probes/probe-subscription-variants.seed1.out` → `deskWithoutSubscription`
  vs `deskWithSubscription`: `costCents: 0` for both sources in both
  conditions and `lagDays` unchanged (`2` and `null`); only
  `observationFidelity` drops (`0.57 → 0.314`, `0.405 → 0.223`).

**Impact.** The catalog description says the desk "waives covered visit fees",
but there is nothing to waive. An agent comparing offers cannot get a
timeliness or cash benefit from this 60,000c purchase.

**Fix.**

1. Either give the covered sources non-zero fees in
   `PUBLISHED_ADVICE_SOURCES` (or include paid sources in the desk's
   `coveredSourceIds`) or remove the "waives visit fees" claim from the
   `advisory_desk` description and name it a fidelity bundle.
2. If timeliness is intended for the lender, set
   `advisory_desk.lagReductionDays` to `1` or `2` so `advisedLagDays` has a
   real effect for `farm_lender`.
3. Add a catalog test asserting every subscription whose description promises
   a fee waiver actually covers a source with `costCents > 0`.

---

## F-06 (Low) — Enabling tool missing from subscription catalogues

**Symptom.** `get_info_network` and `get_subscriptions` return the subscription
catalogue without `enablingTool: 'subscribe'`.

**Evidence.**

- `probes/probe-subscription-metadata.seed1.out` →
  `freshInfoNetworkCatalogue.hasEnablingToolOnCatalogue: false`,
  `freshGetSubscriptions.hasEnablingToolOnCatalogue: false`.
- Source: `src/farmbench/tools/registry/info-economy.ts:137` (`catalogue()`)
  and `info-economy.ts:667–700` (`get_subscriptions`) spread raw
  `SUBSCRIPTION_CATALOG` entries. By contrast,
  `info-value.ts:194–200` adds `enablingTool: 'subscribe'` per row.

**Fix.** Map `SUBSCRIPTION_CATALOG` to add `enablingTool: 'subscribe'` in
`get_info_network`'s catalogue and `get_subscriptions`'s catalogue (use one
shared helper so all three surfaces agree).

---

## F-07 (Low) — Lag reduction applies to only half the offers

**Symptom.** `advisedLagDays` reduces lag only for `market_news` and
`agronomy_service`; `weather_premium` and `advisory_desk` declare
`lagReductionDays: 0`.

**Evidence.**

- `SUBSCRIPTION_CATALOG` (`info-subscriptions.ts:32–79`): `market_news` 1,
  `weather_premium` 0, `agronomy_service` 1, `advisory_desk` 0.
- `probes/probe-subscription-loop.seed1.out`: `market_analyst` lag `1 → 0`
  with `market_news`; the weather source lag is already 0 and the desk's
  `farm_lender` remains at lag 2.
- `lat.md/information-programs.md#Sensors and subscriptions` describes
  `advisedLagDays` as the timeliness authority without noting this coverage
  split.

**Fix.** Either state in the catalog and docs that timeliness reduction is
offer-scoped (2 of 4 offers), or add a real lag reduction to the offers that
cover lagging sources (e.g., `advisory_desk` → `farm_lender`).

---

## Verification gaps (not findings)

- No full 1,460-tick (365-day) subscription dispatcher probe was executed. The
  committed `realism/bench/bench.json` records `2,407,857 ms` for one year in
  this environment. The day-1–5 persistence probe and the day-365 expiry
  boundary are the runtime evidence; the full-year contract is source-verified
  plus the published reference artifact
  (`docs/reference/scripted-year-baseline.json`).
- The price-signal decision probe stops at the engine-owned
  `adviceSalePriceMultiplier` (with the live `sell_spot` caller chain named)
  because the seed-1 starting farm has no harvested corn lot on day 1.


---

## Implementation status (2026-12-31)

Every finding below ends in **Implemented and verified**. The original audit
evidence above is preserved; this section records the fixes made after the
audit and the fresh evidence gathered against the current tree at seed `1`.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/state/invariants-extra.ts#pendingAdviceRequestInvalid` (now `isStagedAdviceTopic`), `src/farmbench/engine/market-advice.ts#isWeatherAdviceTopic` / `#isStagedAdviceTopic`, `src/farmbench/tools/registry/info-advice.ts` weather topic path | `tests/unit/entity-readiness/subscription-timeliness-farmer.test.ts` ("weather advice is accepted, satisfies invariants and weather_premium tightens it"); `probes/probe-subscription-variants.seed1.after.out` → `adviceCode: "OK"`, `adviceCostCents 2000 → 0`, `adviceObservationFidelity 0.81 → 0.486` |
| F-02 | Medium | Implemented and verified | `src/farmbench/engine/observe.ts#buildObservation` (default `infoNetwork`, `catalogues.subscriptions` + `catalogues.subscriptionsEnablingTool`) | `tests/unit/entity-readiness/subscription-timeliness-farmer.test.ts` ("a fresh observation exposes the subscription catalogue and subscribe tool"); `probes/probe-subscription-metadata.seed1.after.out` → `infoPresent: true`, `hasSubscriptionCatalogue: true` |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/info-subscriptions.ts#isSourceCoveredBySubscription`, `src/farmbench/tools/registry/info-advice.ts` sources list `coveredBySubscription` | test "free sources are not reported as subscription-covered"; `probes/probe-subscription-metadata.seed1.after.out` → all four free sources `coveredBySubscription: false`, then `true` for `farm_lender` after `advisory_desk` |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/info-state.ts#AdviceRead` (`chargedCostCents`, `deliveredLagDays`), `src/farmbench/tools/registry/info-advice.ts` read creation, `src/farmbench/engine/observe.ts` retained-read projection, `src/farmbench/engine/state/invariants-sensing-marketing-water.ts` validation | test "a retained read keeps its charged cost and lag after a later subscription"; `probes/probe-subscription-metadata.seed1.after.out` → after `market_news` purchase the read still reports `chargedCostCents: 50000`, `deliveredLagDays: 1` |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG` (`advisory_desk.lagReductionDays: 1`, description names the lender lag shortening instead of claiming a vacuous waiver) | test "the advisory desk shortens the lender lag it covers" (lag `2 → 1`); `probes/probe-subscription-variants.seed1.after.out` → `deskWithSubscription.lender.lagDays: 1` with `publishedLagDays: 2` |
| F-06 | Low | Implemented and verified | `src/farmbench/engine/info-subscriptions.ts#subscriptionCatalogue`, `src/farmbench/tools/registry/info-economy.ts#catalogue` and `get_subscriptions` | test "a fresh observation exposes the subscription catalogue and subscribe tool"; `probes/probe-subscription-metadata.seed1.after.out` → both `hasEnablingToolOnCatalogue: true` |
| F-07 | Low | Implemented and verified | `src/farmbench/engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG` (`advisory_desk.lagReductionDays: 1`), `lat.md/information-programs.md#Sensors and subscriptions` | test + variants probe above; `weather_premium` covers a zero-lag source so it buys fidelity/fee relief rather than timeliness, now documented as offer-scoped |

### Intentional behavior changes

- `advisory_desk` now reduces the covered `farm_lender` advice lag by one day
  (`lagReductionDays: 1`) instead of advertising a vacuous `0c` fee waiver; the
  catalog description reflects this.
- `get_info_network`, `get_subscriptions` and the observation `catalogues` now
  publish `subscriptions` entries carrying `enablingTool: 'subscribe'`.
- `AdviceRead` now persists the actual `chargedCostCents` and `deliveredLagDays`
  at read time; legacy records without those fields still fall back to the
  current subscription terms.

### Golden / reference artifact impact

- `docs/reference/tools/*.json` and any tool-schema/observation reference
  artifacts will drift because the observation `catalogues` gained the
  `subscriptions` rows and `advisory_desk` now reports `lagReductionDays: 1`.
  These were not regenerated (per the task's no-regeneration rule); reference
  comparability for the subscription catalogues should be refreshed when the
  golden/reference artifacts are next regenerated.
