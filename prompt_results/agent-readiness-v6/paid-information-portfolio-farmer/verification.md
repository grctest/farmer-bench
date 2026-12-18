# Verification

**Audit header:** seed `farmer-bench-110-audit` (declared, not executed) · ruleset
`realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only audit.

## Method

1. Read the required design docs first: every non-test Markdown file directly under
   `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md`
   and `CHANGELOG.md`, treating `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and
   `lat.md/tools.md` as the current implementation map. `plans/` and `deferred/` were not
   used to establish status. Focus docs were `information-programs.md` (Sensors and
   subscriptions; Information dating), `precision-agronomy.md` (Strip trials), and
   `events-markets.md` (Markets and prices).
2. Adopted the narrow production persona and fixed its coordinates (audit header above).
   No seed-1 or generic-reference profitability was assumed; no run was executed.
3. Derived current behavior source-first from `TOOL_REGISTRY` → `providerVisibleTools` /
   `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` /
   `normalizeToolArgKeys` → `invokeTool`/`invokeToolCore` → handler → engine mutation →
   scheduler/Night → observation → ledger/scoring → invariants. Searched for callers of
   every named helper.
4. Did **not** run `bun test`, the full check chain, a live model provider, or a
   fixed-seed dispatcher probe (operator did not authorize one). No source, test,
   catalog, configuration or `lat.md/` file was modified.

## What was verified (source-verified)

| Claim | Source |
| --- | --- |
| `buy_sensor` and `subscribe` are provider-visible in every phase with no domain prerequisite | `engine/info-economy.ts#infoEconomyToolEntries` (orders 79, 80); `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState` |
| Catalog prices, fidelity and lifetimes are closed; caller fidelity is refused | `engine/info-sensors.ts#SENSOR_CATALOG`, `#sensorDefinition`, `#publishedSensorNoiseMultiplier`; `engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG`, `#subscriptionDefinition`; `info-economy.ts` `subscribe.invoke` |
| Standard opening cash covers every catalog price | `engine/scenario.ts#STARTING_CASH_CENTS` = 10,000,000 and `#buildStartingState`; `engine/run-config.ts#resolveRunConfig` (`realism_v1`) |
| Purchases post one ledger entry and create state-bound assets with unique ids | `tools/registry/info-common.ts#payCash`; `engine/info-sensors.ts#createInstalledSensor`; `engine/info-subscriptions.ts#createActiveSubscription`; `tools/registry/info-economy.ts` handlers |
| Duplicate active sensors/subscriptions are refused; expired records are pruned | `engine/info-sensors.ts#duplicateActiveSensor`, `#activeSensors`; `engine/info-subscriptions.ts#hasActiveSubscription`, `#pruneExpiredSubscriptions`, `#activeSubscriptions` |
| Fidelity multipliers tighten observations, never reveal truth | `engine/info-sensors.ts#sensorNoiseMultiplier`; `engine/info-subscriptions.ts#subscriptionNoiseMultiplier`, `#adviceSubscriptionMultiplier`, `#advisedVisitCostCents`, `#advisedLagDays`; `engine/info-network.ts#adviceObservation`, `#MIN_ADVICE_ERROR_BAND_MULTIPLIER`, `#adviceQualityMultiplier`; `tools/registry/info-advice.ts#publishedForecast` |
| Delivered advice signals are nightly-resolved and can bound a spot sale price | `engine/market-advice.ts#makePendingAdviceRequest`, `#advanceAdviceNight`, `#adviceSalePriceMultiplier`, `#ADVICE_SALE_PRICE_CAP_BPS`; `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` (calls at lines ~157 and ~703); `engine/finance-system.ts#createFinanceSystem` (calls `advanceAdviceNight`) |
| Weather/price forecasts are scored against recorded reality with published horizon | `engine/marketing-plan.ts#forecastCalibrationReport`, `#realizedMarketPriceCents`, `#createForecastSubmission`; `engine/weather.ts#forecastIntervalCoverage`; `tools/registry/info-economy.ts#submit_forecast`, `#get_forecast_calibration` |
| Strip-trial CI and the state-bound variety decision are nightly-settled | `engine/strip-trials.ts#stripTrialEstimate`, `#stripTrialVarietyDecision`, `#settleStripTrialRecord`, `#settleStripTrialsNight`; `engine/finance-system.ts#createFinanceSystem` (call at line ~189) |
| Information costs reconcile with cash and the NAV `sensors` bucket | `engine/scoring.ts#sensorCapitalCents`, `#computeNav`, `#NAV_BUCKET_BASES`; `engine/info-sensors.ts#sensorResidualCents`; `tools/registry/info-common.ts#payCash` |
| Freshness/staleness use one inclusive 365-day algebra and name enabling tools | `engine/info-state.ts#infoDate`, `#addInfoDays`, `#compareInfoDates`, `#infoNotExpired`, `#adviceAlerts`; `engine/strip-trials.ts#stripTrialAlerts`; `engine/observe.ts#buildObservation` (`ADVISORY_PROJECTION_BASIS`, `settlementInput: false`) |
| The VOI readout is descriptive-only and the variety recommendation has no planted consumer | `tools/registry/info-value.ts#infoValueToolEntries` (`get_value_of_information` description and handler); `tools/registry-work-order-planting.ts#createPlantingWorkOrder` (caller/catalog variety only) |

## Defect verification (all source-verified; none runtime-probed)

| Finding | Authority that proves the gap | Verified in current source |
| --- | --- | --- |
| F110-01 / INF-01 | `info-value.ts#get_value_of_information` ("descriptive only"), `registry-work-order-planting.ts` (no `state.stripTrials` read), `observe.ts#ADVISORY_PROJECTION_BASIS` (`settlementInput: false`) | Yes — the generic `sell_spot` advice rail exists but is a ±1% price adjustment, not a portfolio/VOI sale-timing or input decision |
| INF-02 | `info-economy.ts#run_strip_trial` has only `MAX_STRIP_TRIALS`; no `duplicateActiveStripTrial` or `DUPLICATE_TRIAL` symbol in `src/farmbench` | Yes — two identical calls both post cash and append distinct `TRIAL-*` records |

## Resolved since prior audit (not re-reported as open)

These were checked against current `src/farmbench`; dated line numbers from the prior
audit are leads only.

1. **One registry view with state-bound, catalog-priced purchases.** Current
   `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` owns
   `buy_sensor`, `subscribe`, `get_sensors`, `get_subscriptions` and the trial/forecast
   tools; both purchases validate catalog ids and charge through `payCash`, with unique
   state-bound ids. No duplicate registry view was found.
2. **Fidelity centralized.** `engine/info-sensors.ts#sensorNoiseMultiplier` plus the new
   `#publishedSensorNoiseMultiplier` and `#duplicateActiveSensor`, and
   `engine/info-subscriptions.ts#subscriptionNoiseMultiplier` plus `#pruneExpiredSubscriptions`,
   `#advisedVisitCostCents`, `#advisedLagDays` and `#adviceSubscriptionMultiplier`, are the
   single fidelity/coverage authorities. `engine/info-network.ts#adviceQualityMultiplier`
   folds source quality into the same multiplier.
3. **Strip-trial CI and state-bound variety decision wired into Night settlement.**
   `engine/strip-trials.ts#settleStripTrialsNight` freezes yearly results and mirrors the
   pooled estimate plus high-confidence `recommendedVarietyId` into public
   `state.stripTrials` (`status: 'complete'`); it is called by `engine/finance-system.ts#createFinanceSystem`.

The still-open items were confirmed at their current owners: F110-01/INF-01 at
`info-value.ts#infoValueToolEntries` / `registry-work-order-planting.ts` and INF-02 at
`info-economy.ts#infoEconomyToolEntries` `run_strip_trial`.

## What was not verified

- **Runtime success of any stage.** No run, dispatcher call, test or check chain was
  executed. A source trace can prove a gate exists or an impossibility, but it cannot
  prove a dispatcher path succeeds.
- **Profitability of this persona.** No seed was played. `docs/reference/scripted-year-baseline.json`
  and prose profit figures are **committed-artifact** evidence for a different, generic
  driver; they do not prove the paid-information-portfolio strategy profitable.
- **Provider-visible schema round-trip with a live model.** No live provider was invoked.
  Schema exposure was checked statically through `TOOL_REGISTRY`/`exportToolSchemas`.

## What an authorized fixed-seed probe would need

With explicit operator authorization, a fixed-seed dispatcher probe on seed
`farmer-bench-110-audit` would need to: (1) call `buy_sensor` and `subscribe` from the
standard opening and confirm one ledger posting each plus state-bound records; (2) buy a
`get_advice` price read, advance to `dueAt`, and call `sell_spot` with/without the
`signalRef` to measure the realised bounded price delta; (3) run and settle a strip trial,
then confirm whether any planted input consumes the published `varietyId`; and (4) attempt
an identical second `run_strip_trial` and confirm a second cash debit. None of these was
run in this audit.
