# Findings and fixes

**Audit header:** seed `farmer-bench-110-audit` (declared, not executed) · ruleset
`realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only audit,
no dispatcher probe.

Every finding below is **source-verified** in the current checkout. No runtime result is
claimed. Regression scenarios are proposed test designs, not executed tests.

| ID | Severity | Stage | One-line summary |
| --- | --- | --- | --- |
| F110-01 / INF-01 | **High** | 2, 4, 5 | Purchased fidelity tightens observations only; no handler turns the portfolio into a state-priced sale-timing or input decision. |
| INF-02 | Low | 4 | Identical strip trials can be started repeatedly. |

Counts: 0 Critical, 1 High, 0 Medium, 1 Low.

---

## F110-01 / INF-01 — High: purchased fidelity has no state-priced decision bridge

**Where (current symbol owners):**

- `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` —
  `get_value_of_information` (order 85.5). Its description ends "This is descriptive
  only."; the handler returns sensors, subscriptions, scouting precision,
  `trialEstimates`, `forecastCalibration` (including price `actual`) and a `pricing`
  block of costs/enabling tools, but no expected-return or decision field, and no
  handler consumes its output.
- `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` /
  `#createZonedPlantingWorkOrder` — resolve the planted variety only from
  `stringArgAny(input, 'variety', 'varietyId', 'variety_id')` and the catalog. There is no
  `state.stripTrials` lookup, so the recommendation published by
  `src/farmbench/engine/strip-trials.ts#settleStripTrialsNight` onto
  `state.stripTrials.varietyId` is a dead-end readout for the input side.
- `src/farmbench/engine/observe.ts#buildObservation` — the compact `info` slice is
  `ADVISORY_PROJECTION_BASIS` with `settlementInput: false`; it never carries a decision.
- Partial bridge that does **not** close the finding:
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` (order 22)
  calls `adviceSaleDecision` and `adviceSalePriceMultiplier`, and
  `src/farmbench/tools/registry/markets.ts#marketsToolEntries` /
  `src/farmbench/engine/marketing-contracts.ts#priceHtaContract` consume basis/HTA
  signals via `adviceBasisLockDecision` / `adviceHtaDecision`. These are generic paid-advice
  rails: the price move is capped by `ADVICE_SALE_PRICE_CAP_BPS = 100`, does not depend on
  the portfolio's expected return, and does not choose sale timing, quantity share,
  variety or input rate.

**Evidence (source-verified):** the purchased fidelity chain is real and wired:
`info-sensors.ts#sensorNoiseMultiplier` and
`info-subscriptions.ts#subscriptionNoiseMultiplier`/`adviceSubscriptionMultiplier` feed
`get_advice.invoke`'s `fidelityMultiplier` (`info-advice.ts`, lines ~545–603), which scales
noise and narrows `adviceObservation`'s published band; `advanceAdviceNight`
(`market-advice.ts`) delivers a `PriceSignal` whose `observation.value` is then used by
`adviceSalePriceMultiplier`. But `info-value.ts#get_value_of_information` never computes or
posts a decision, no planting handler reads `state.stripTrials`, and the observation `info`
slice is labelled advisory-only. Therefore the information portfolio yields a tighter
*view* but not a state-priced sale-timing or input *decision*.

**Impact:** the persona pays real cash for sensors, subscriptions, forecasts and trials,
but its economic edge is either a generic ±1% advice price adjustment or no settled
consequence at all. The strategy's premise — "turn information into better marketing and
agronomy decisions" — is only partly realised; profitability of this narrow loop is not
established (no run executed).

**Exact fix:**

1. `src/farmbench/tools/registry-work-order-planting.ts` — add optional
   `useTrialRecommendation: boolean` to `createPlantingWorkOrder` and
   `#createZonedPlantingWorkOrder`. When true, resolve the latest
   `state.stripTrials` row with `status === 'complete'`, matching `fieldId` and `cropId`,
   and use its `varietyId` in place of the caller variety; echo the caller `variety` in
   `ignoredArgs`. If none exists, return `NO_TRIAL_RECOMMENDATION` with
   `enablingTool: 'get_trial_results'`. This makes the strip-trial CI a state-priced input
   decision.
2. `src/farmbench/tools/registry/info-value.ts#get_value_of_information` — add a
   `decision` block that computes an expected-return delta from the noise-tightened
   `adviceObservation`/`stripTrialEstimate` against the engine quote, and names the two
   concrete consumers (`sell_spot` with `signalRef`, planting with
   `useTrialRecommendation`) via `enablingTool`. Keep `settlementInput: false` on the
   readout itself; the effect is booked by the consumer handlers.
3. `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` — expose an
   advice-led sale-timing/quantity decision: when a fresh, crop-matched price signal's
   `observation.value` exceeds the current engine quote by more than the published
   `ADVICE_SALE_PRICE_CAP_BPS` threshold, return an actionable `sell_now` hint carrying the
   `signalRef` and a `saleSharePct` that `sell_spot` applies to the sold quantity, so the
   tightened signal changes *when/how much* is sold, not only the unit price.

**Positive regression scenario:** buy `market_terminal` + `market_news`, buy a
`get_advice` price read from `market_analyst`, advance to the signal's `dueAt`, then call
`sell_spot` with the delivered `signalRef`. Assert the settled price differs from the
no-signal baseline by the bounded multiplier, that `get_value_of_information` reports the
same expected-return delta, and that a completed high-confidence strip trial followed by
`createPlantingWorkOrder(useTrialRecommendation: true)` plants the recommended variety
and posts the corresponding yield trait at harvest.

**Negative regression scenario:** a stale or wrong-crop `signalRef` returns
`STALE_ADVICE`/`ADVICE_SUBJECT_MISMATCH` with the sale price byte-identical to baseline;
with no completed high-confidence trial, `useTrialRecommendation: true` returns
`NO_TRIAL_RECOMMENDATION` and the explicit caller variety still plants unchanged; with no
sensors/subscriptions the VOI decision delta is zero and no enabling action is advertised.

---

## INF-02 — Low: identical strip trials can be started repeatedly

**Where:** `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`,
`run_strip_trial.invoke` (lines ~971–1056). After the `MAX_STRIP_TRIALS = 12` check the
handler goes straight to `createStripTrialRecord`; there is no duplicate-design guard.
`src/farmbench/engine/strip-trials.ts` has no `duplicateActiveStripTrial` helper and no
`DUPLICATE_TRIAL` result code appears anywhere in `src/farmbench`.

**Evidence (source-verified):** two identical calls (same `fieldId`, `cropId`, `varietyA`,
`varietyB`, `replicates`, `durationYears`) both pass validation, each posts
`payCash(trial.costCents, 'Strip trial setup: <field>')`, and each appends a distinct
`TRIAL-<year>-<day>-<n>` record. `settleStripTrialsNight` settles each record once, so the
farm can pay repeatedly for the same conclusion and accumulate conflicting CI rows. The
sensor and subscription purchase paths already have the correct pattern via
`duplicateActiveSensor` and `hasActiveSubscription`.

**Impact:** wasted cash and owner hours, an inflated `stripTrials` list toward the 12-record
cap, and multiple "conclusions" from one design — an economical-repeatability defect.

**Exact fix:** add
`src/farmbench/engine/strip-trials.ts#duplicateActiveStripTrial(trials, fieldId, cropId, varietyA, varietyB, current)`
mirroring `info-sensors.ts#duplicateActiveSensor` — it should consider only trials with
`status === 'running'` or fewer than `durationYears` settled years, so a completed trial
can be legitimately replicated in a later year. In `run_strip_trial.invoke`, call it
before `createStripTrialRecord` and return
`{ code: 'DUPLICATE_TRIAL', data: { existingTrialId, fieldId, cropId, varietyA, varietyB, enablingTool: 'get_trial_results' } }`
with unchanged `state`. Register `DUPLICATE_TRIAL` in the tool result-code taxonomy
(`src/farmbench/tools/tool-codes.ts` / `error-model` classification).

**Positive regression scenario:** start a 2-replicate, 1-year corn A/B trial on field F1;
a second identical call on F1 returns `DUPLICATE_TRIAL`, cash and the ledger are
unchanged, and only one `TRIAL-*` record exists. A different variety pair, a different
field, or the same design started after the first trial reaches `status: 'complete'` in a
later year succeeds and posts its own cost.

**Negative regression scenario:** with no existing trials the first call succeeds and
posts exactly one expense; an expired/completed trial does not block a fresh replicate;
two trials for different crops on the same field are both allowed.
