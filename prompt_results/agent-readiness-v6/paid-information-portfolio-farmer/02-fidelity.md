# Stage 2 — Fidelity

**Header:** seed `farmer-bench-110-audit` (declared, not executed) · ruleset `realism_v1` ·
opening `standard` · horizon 365 days / 1,460 ticks · source-only audit, runtime not
re-probed.

**Stage verdict: Functional for the observation view; the decision consequence is
partial (F110-01).** Each purchased asset tightens only the band it covers, and no
published readout reveals hidden truth. The multipliers do reach real consumers
(`scout_field_visit`, `run_strip_trial`, `get_advice`), but the user-facing VOI readout
is descriptive-only and no handler converts the purchased portfolio into a state-priced
sale-timing or input decision.

## Evidence matrix

| Gate | Public tool / action | Schema & registration | Handler (source symbol) | Engine mutation / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Evidence class | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `get_sensors`, `get_subscriptions` | `infoEconomyToolEntries` orders 79.5 / 80.5, phase `*` | `sensorNoiseMultiplier` (`info-sensors.ts`), `adviceSubscriptionMultiplier` (`info-subscriptions.ts`), `adviceQualityMultiplier` (`info-network.ts`) | — | Multipliers derived from active records only; 0.15 floor in all three | `get_subscriptions` publishes combined and per-source multipliers; `get_sensors` publishes each device's `noiseMultiplier` | — | source-verified | Functional |
| Executed / Effective | `scout_field_visit` | `infoEconomyToolEntries` order 81, domain `observe`, phase `*`, `focus ∈ {pest,weed,nutrient,moisture,stand}` | `scout_field_visit.invoke` (lines ~634–786): `sensorNoiseMultiplier` × `scoutingSubscriptionMultiplier`, floor 0.15, passed into `createScoutingRecord` | `appendScoutingRecord` + `appendFieldScoutingObservation`; no Night caller for the read itself | `scoutingHistory[]` and per-field `scoutingHistory[]`; record noise is a function of purchased assets | `toScoutingObservationState` publishes `pressure`, `uncertainty = noise × 0.25`, `source: 'sensor' | 'walk'`; advisory `treatment` flag from `pestTreatmentDecision` | Cash/owner hours posted once | source-verified | Functional |
| Effective | `get_advice` | `infoAdviceToolEntries` order 54, phase `*`, explicit `inputSchema` with `sourceId`, `topic`, `signalRef`, `adviceReadId`, … | `get_advice.invoke` (`info-advice.ts#infoAdviceToolEntries`): `sensorMultiplier` (weather or market), `adviceSubscriptionMultiplier`, `adviceQualityMultiplier`, `adjustedRiskRate` folded into `fidelityMultiplier`, floor 0.15; `adviceObservation(source, truth, noise, fidelity)` | Stages `pendingAdviceRequests` / `weatherSignalRequests`; `advanceAdviceNight` (`market-advice.ts`) resolves them into `deliveredSignals` at `dueAt` | `pendingAdviceRequest.fidelity` captured at request time; `adviceObservation` computes value + coarse band from published parameters only | `observationFidelity`, `errorBandBeforeSensor`/`AfterSensor`, `signalRef`, `decisionUsable: false` on the immediate read; `adviceSignalView` on delivery | `professional_fees` debit / cash credit for paid reads; subscription may waive fee | source-verified | Functional |
| Effective | `run_strip_trial` | `infoEconomyToolEntries` order 82, phase `*` | `run_strip_trial.invoke`: `sensorNoiseMultiplier(['field_sensor'])` × `subscriptionNoiseMultiplier(['agronomy'])`, floor 0.15, passed to `createStripTrialRecord` | Persists trial record; `trialYearResult` scales plot noise by `0.08 × noiseMultiplier` | `StripTrialRecord.noiseMultiplier` is state-bound | `get_trial_results` publishes the pooled 80% CI | Cash + owner hours posted once | source-verified | Functional |
| Hidden-truth boundary | `adviceObservation`, `publishedForecast` | — | `info-network.ts#adviceObservation` derives the band from `bias`, `spread` and rounded value, never `|rounded − truth|`; `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15`; `info-advice.ts#publishedForecast` only tightens published intervals | — | Multipliers clamped to 0.15–1; stacking cannot drive error to zero | Published `errorBand` is explicitly "not an error bound"; `truthObservedAt` is a date, not a truth value | — | source-verified | Functional |
| Observable / recoverable | `get_advice`, `adviceAlerts`, `stripTrialAlerts` | Orders 54 / 82.5, phase `*` | `adviceAlerts` (`info-state.ts`), `stripTrialAlerts` (`strip-trials.ts`) | — | Dated artifacts use `infoDate`/`addInfoDays`/`infoNotExpired` (`info-state.ts`) | Reads inside the 2-day expiry window surface as alerts naming `get_advice`; strip-trial readiness names `get_trial_results`; expired feeds name `subscribe` | — | source-verified | Functional |
| Decision consequence | `get_value_of_information`, `sell_spot(signalRef)` | `infoValueToolEntries` order 85.5, phase `*`; `sell_spot` order 22, phase `E` | `get_value_of_information` is explicitly "descriptive only" (`info-value.ts`); `sell_spot` consumes a delivered *signal* via `adviceSaleDecision`/`adviceSalePriceMultiplier`, not a portfolio/VOI decision | `sell_spot` applies a bounded ±1% price factor; `sign_marketing_contract`/`price_hta` consume basis/HTA signals | No handler consumes a portfolio-level expected-return field or a strip-trial variety recommendation for planting | VOI readout reports costs and calibration but no action; `buildObservation` info slice is `ADVISORY_PROJECTION_BASIS` with `settlementInput: false` | Generic advice price adjustment posts in the sale; no information-specific settlement line | source-verified | **Partial (F110-01)** |

## Trace

1. **Exposure.** Fidelity helpers are internal engine functions reached through provider
   tools (`scout_field_visit`, `run_strip_trial`, `get_advice`) and disclosed through the
   read tools; none is a free oracle.
2. **Reachability.** Purchased assets are active immediately: `activeSensors` and
   `activeSubscriptions` filter only on inclusive info-date expiry. `get_advice` reads the
   same `infoNetwork.sensors`/`subscriptionRecords` seams written by `buy_sensor`/
   `subscribe` (both are `InfoEconomyExtension` fields).
3. **Execution.** `get_advice` composes `sensorMultiplier × subscriptionMultiplier ×
   adviceQualityMultiplier × adjustedRiskRate` into a single `fidelityMultiplier`
   clamped to [0.15, 1]. That multiplier scales the seeded noise draw and narrows the
   published band via `adviceObservation`; weather topics tighten published forecast
   intervals via `publishedForecast`.
4. **Effectiveness.** Only the covered band tightens: `sensorNoiseMultiplier` filters by
   `SensorKind` and field scope; `adviceSubscriptionMultiplier` requires a covering
   `sourceId` (otherwise returns 1); `advisedVisitCostCents`/`advisedLagDays` waive fee
   and lag only for covering sources. Hidden truth is never published: the band is from
   published parameters, and `adviceObservation` omits the truth/noise draw.
5. **Observation and recovery.** Multipliers, coverage, source fidelity, lag and expiry
   are published by `get_sensors`, `get_subscriptions`, `get_advice`, and the compact
   `info` slice of `buildObservation` (`observe.ts#buildObservation`, labelled
   `ADVISORY_PROJECTION_BASIS`, `settlementInput: false`). Stale reads name `get_advice`;
   lapsed feeds name `subscribe`.
6. **Settlement and durability.** Fidelity is a view property, not a settlement input by
   design. The one bridge to a priced decision is the generic delivered advice signal:
   `advanceAdviceNight` builds a `PriceSignal` whose `observation.value` was computed
   with the purchased fidelity, and `sell_spot` applies `adviceSalePriceMultiplier`
   inside `ADVICE_SALE_PRICE_CAP_BPS = 100`. This is a real but generic ±1% price rail;
   it does not use the portfolio's expected return and does not choose sale timing.
7. **Repeatability and economics.** Fidelity persists while the asset is active and
   disappears on expiry. `get_value_of_information` reports what was bought and its
   calibration, but no consumer turns it into a priced decision — F110-01.

## Stage findings

- **F110-01 / INF-01 (High)** — purchased fidelity has no state-priced sale-timing or
  input decision; the VOI readout is descriptive-only. See
  [`findings-and-fixes.md`](findings-and-fixes.md).
