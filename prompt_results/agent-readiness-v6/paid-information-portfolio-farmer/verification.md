# Verification

Verification pass on 2026-12-28 against the current `src/farmbench` and
`lat.md/` trees. All checks are **source-verified**; no runtime probe was run.

**Audit header:** seed `farmer-bench-110-audit` (declared, not executed) ·
ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks.
The prompt document's minimal fixed-seed dispatcher probe was not executed
because operator authorisation for a runtime probe was not granted.

## Source symbol anchors

| Anchor | File | Symbol present | Occurrences in `src/farmbench` (non-test `.ts`) |
| --- | --- | --- | --- |
| `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` | yes | yes | 7 |
| `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier` | yes | yes | 9 |
| `src/farmbench/engine/info-network.ts#adviceQualityMultiplier` | yes | yes | 7 |
| `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` | yes | yes | 6 |
| `src/farmbench/providers/prompt.ts#buildDayPrompt` | yes | yes | 7 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | 40 |
| `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier` | yes | yes | 4 |
| `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor` | yes | yes | 3 |
| `src/farmbench/engine/info-subscriptions.ts#pruneExpiredSubscriptions` | yes | yes | 3 |
| `src/farmbench/engine/strip-trials.ts#stripTrialVarietyDecision` | yes | yes | 2 |
| `src/farmbench/engine/strip-trials.ts#settleStripTrialsNight` | yes | yes | 3 |
| `src/farmbench/engine/strip-trials.ts#settleStripTrialRecord` | yes | yes | 2 |
| `src/farmbench/engine/scoring.ts#sensorCapitalCents` | yes | yes | 2 |
| `src/farmbench/engine/market-advice.ts#adviceSaleDecision` | yes | yes | 10 |
| `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier` | yes | yes | 3 |
| `src/farmbench/engine/market-advice.ts#adviceBasisLockDecision` | yes | yes | 4 |
| `src/farmbench/engine/market-advice.ts#adviceHtaDecision` | yes | yes | 4 |

A symbol occurrence count includes its declaration and at least one live
consumer for every anchor above (no zero-caller anchor found).

## Source files re-read (current tree)

- `src/farmbench/tools/registry.ts` — `TOOL_REGISTRY` (line 882),
  `providerVisibleTools` (1006), `availableToolsForState` (1092),
  `exportToolSchemas` (1208), info entry composition (145-147).
- `src/farmbench/runner/dispatcher.ts` — state-aware tool list (560),
  `normalizeToolArgKeys`/`validateToolArgs` (1398-1405).
- `src/farmbench/runner/tool-validation.ts` — `validateToolArgs` (252);
  `src/farmbench/tools/registry-types.ts` — `normalizeToolArgKeys` (354).
- `src/farmbench/tools/registry/info-economy.ts` — `infoEconomyToolEntries`
  (271), `buy_sensor` (275), `get_sensors` (430), `subscribe` (469),
  `get_subscriptions` (667), `scout_field_visit` (709), `run_strip_trial` (946),
  `get_trial_results` (1142), `record_marketing_plan` (1178),
  `get_marketing_plan` (1247), `submit_forecast` (1272),
  `get_forecast_calibration` (1445).
- `src/farmbench/tools/registry/info-advice.ts` — `infoAdviceToolEntries` (267),
  `get_advice` (271), fidelity composition (577-607), lag/cost/waiver, expired
  subscription response (459-461).
- `src/farmbench/tools/registry/info-value.ts` — `infoValueToolEntries` (46),
  `get_value_of_information` (80) and its `enablingTool: 'subscribe'` (199).
- `src/farmbench/engine/info-sensors.ts` — catalogue (34), `sensorDefinition`,
  `createInstalledSensor` (147), `activeSensors` (174),
  `duplicateActiveSensor` (189), `sensorNoiseMultiplier` (203),
  `scoutingSensorMultiplier` (237), `weatherSensorMultiplier` (252),
  `marketSensorMultiplier` (260), `sensorResidualCents` (272),
  `publishedSensorNoiseMultiplier` (101).
- `src/farmbench/engine/info-subscriptions.ts` — catalogue (32),
  `createActiveSubscription` (103), `activeSubscriptions` (127),
  `pruneExpiredSubscriptions` (142), `hasActiveSubscription` (150),
  `subscriptionNoiseMultiplier` (162), `advisedVisitCostCents` (176),
  `advisedLagDays` (194), `scoutingSubscriptionMultiplier` (211),
  `adviceSubscriptionMultiplier` (256).
- `src/farmbench/engine/info-network.ts` — `PUBLISHED_ADVICE_SOURCES` (51),
  `adviceObservation` (432), `adviceQualityMultiplier` (549),
  `adviceBiasScore`/`adviceConflictDiscount` (530-538).
- `src/farmbench/engine/info-state.ts` — `MAX_ADVICE_READS` (208),
  `recordAdviceRead` (243), `activeAdviceReads` (253), `adviceAlerts` (281),
  `infoDate`/`addInfoDays`/`compareInfoDates`/`infoNotExpired` (314-342).
- `src/farmbench/engine/strip-trials.ts` — `stripTrialYearReady` (49),
  `stripTrialCostCents`/`stripTrialOwnerHours` (60-74),
  `createStripTrialRecord` (88), `stripTrialEstimate` (173),
  `stripTrialVarietyDecision` (249), `settleStripTrialRecord` (288),
  `settleStripTrialsNight` (329), `stripTrialAlerts` (409).
- `src/farmbench/engine/market-advice.ts` — `adviceSaleDecision` (527),
  `adviceSalePriceMultiplier` (563), basis/HTA decisions (710-719),
  `ADVICE_SALE_PRICE_CAP_BPS` (87), `advanceAdviceNight` (394).
- `src/farmbench/engine/marketing-plan.ts` — `createForecastSubmission` (330),
  `forecastCalibrationReport` (466).
- `src/farmbench/engine/finance-system.ts` — Night calls `advanceAdviceNight`
  (183) and `settleStripTrialsNight` (187).
- `src/farmbench/engine/scoring.ts` — `sensorCapitalCents` (389),
  `navCore` (1130), `computeNav` (1141), `FORCED_LIQUIDATION_HAIRCUTS.sensors`
  (1178).
- `src/farmbench/engine/observe.ts` — `buildObservation` (5509), `infoView`
  (5632, 6017); `src/farmbench/engine/observe-alerts.ts` — strip-trial alerts
  (295, 3428), `advice:stale_signal` alert (3473, 3510).
- `src/farmbench/engine/ledger.ts` — `postLedgerEntry` (150),
  `accountBalanceCents` (418); `src/farmbench/tools/registry/info-common.ts` —
  `readInfo`/`withInfo`/`payCash` (18-78).
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` — `signalRef`
  decision (150-192) and price application (702-720);
  `src/farmbench/tools/registry/markets.ts` — `adviceBasisLockDecision` (977);
  `src/farmbench/engine/marketing-contracts.ts` — `priceHtaContract` (822),
  `adviceHtaDecision` (872); `src/farmbench/tools/registry-work-orders.ts` —
  `adviceSaleDecision` (1019), storm gate (1076-1087), frost gate
  (1116-1145).
- `src/farmbench/engine/state/invariants-sensing-marketing-water.ts` —
  `assertStripTrials` (226), `assertInfoNetworkExtendedState` (588-631).
- Opening: `src/farmbench/engine/state/opening-scenarios.ts` (23, 71),
  `src/farmbench/engine/scenario.ts` (80).

## `lat.md` references resolved

| Reference | Resolved |
| --- | --- |
| `lat.md/information-programs.md#Sensors and subscriptions` | yes (`lat.md/information-programs.md:21`) |
| `lat.md/information-programs.md#Information dating` | yes (`lat.md/information-programs.md:59`) |
| `lat.md/precision-agronomy.md#Strip trials` | yes (`lat.md/precision-agronomy.md:39`) |
| `lat.md/events-markets.md#Markets and prices` | yes (`lat.md/events-markets.md:9`) |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |

## Claim-level evidence matrix (summary)

| Claim | Evidence class | Check |
| --- | --- | --- |
| `buy_sensor`/`subscribe` are provider-visible, phase `*`, catalog-priced | source-verified | registry entry + `availableToolsForState` + handler cost math |
| Caller cannot set sensor/subscription fidelity | source-verified | `subscribe` rejects `noiseMultiplier`; sensor price comes from catalog |
| Purchases post once with a unique state id | source-verified | `payCash` single `postLedgerEntry`; `SEN-*` id; duplicate guards |
| Fidelity is coverage-scoped and truth-concealing | source-verified | `sensorNoiseMultiplier` field/kind filter; `adviceObservation` return shape |
| Forecasts are validated and scored against realisations | source-verified | `createForecastSubmission`, `forecastCalibrationReport` |
| Forecasts are free and unconsumed | source-verified | no `payCash`; `forecastSubmissions` readers are calibration/info-value only |
| Strip-trial CI is computed and settled by Night | source-verified | `stripTrialEstimate`; `settleStripTrialsNight` call at `finance-system.ts:187` |
| Strip-trial CI/recommendation has no input-decision consumer | source-verified | `rg 'stripTrials'` readers limited to state/invariant/info-value |
| Recommendation unreachable for 1–2-year trials | source-verified | `confidence === 'high'` requires `results.length >= 3` (`strip-trials.ts:227-234,249-275`) |
| Costs survive tick/year and reconcile with NAV | source-verified | ledger persistence; `sensorCapitalCents` in `computeNav` |
| Advice-to-sale rail is bounded and generic | source-verified | `ADVICE_SALE_PRICE_CAP_BPS = 100`; `adviceSalePriceMultiplier`; `sell_spot` effective price |
| `get_value_of_information` is read-only | source-verified | description "descriptive only" and no state mutation |
| Identical trials can be re-started | source-verified | no duplicate check in `run_strip_trial`; no `DUPLICATE_TRIAL` code |
| `get_sensors` omits promised per-focus multipliers | source-verified | description vs returned data keys (`info-economy.ts:430-468`) |

## Runtime probe status

- Dispatcher probe: **not performed** (no explicit operator authorisation).
- `bun test` / full check chain: **not run** (out of scope for this audit).
- Live model provider: **not run**.
- Therefore no claim in this report is `runtime-probed`; the seed, ruleset,
  opening scenario and horizon are recorded as the declared audit header for a
  future fixed-seed probe.

## Scope guardrails and working-tree state

- Out of scope (not audited): the farmer's home life, post-death succession,
  unrelated tech trees, and hired-labour/contractor capacity beyond the
  information strategy's direct inputs.
- No file outside `prompt_results/agent-readiness-v6/paid-information-portfolio-farmer/`
  was written by this audit; `src/`, tests, catalogs, config and `lat.md/` are
  unchanged.

## Summary

- Anchors checked: 17; missing: 0; zero-caller: 0; unexported: 0.
- `lat.md` references unresolved: 0.
- Report files written: this file plus the index, five stage documents and
  `findings-and-fixes.md`.
- Overall result: **PARTIAL agentic readiness** (2 High, 3 Low).


---

# Post-remediation verification (2026-12-31)

All checks below were run against the current checkout after implementing the
fixes listed in [findings-and-fixes.md](findings-and-fixes.md#implementation-status).
Every command was run with `timeout 180`.

| Command | Result |
| --- | --- |
| `timeout 180 bun test tests/unit/agent-readiness-v6-paid-information-portfolio-farmer.test.ts` | **12 pass / 0 fail** (new regression file) |
| `timeout 180 bun test tests/unit/information-roi-fixes.test.ts` | **8 pass / 0 fail** |
| `timeout 180 bun test tests/market-advice-settlement.test.ts` | **9 pass / 0 fail** |
| `timeout 180 bun test tests/unit/tools/enh-info-value.test.ts` | **3 pass / 0 fail** |
| `timeout 180 bun test tests/unit/engine/owned-sensor-noise-farmer.test.ts` | **7 pass / 0 fail** |
| `timeout 180 bun test tests/unit/tools/information-economy.test.ts` | **13 pass / 2 fail** — both pre-existing and unrelated: (1) `sensor-tightened tMinC keeps a signed p10 below zero` (weather band sign, untouched); (2) `strip trials cost money and produce noisy multi-year results` fails with `[advanced systems] active climate regime has already ended` at simulated year 2 (scenario/climate invariant, untouched) |
| `timeout 180 bunx biome check <touched files>` | **exit 0** — 4 pre-existing warnings, 0 errors |

`bunx biome check` touched files: `src/farmbench/engine/strip-trials.ts`,
`src/farmbench/engine/marketing-plan.ts`,
`src/farmbench/engine/market-advice.ts`,
`src/farmbench/tools/registry/info-economy.ts`,
`src/farmbench/tools/registry/info-value.ts`,
`src/farmbench/tools/registry/markets-tool-sell-spot.ts`,
`src/farmbench/tools/registry-work-order-planting.ts`,
`src/farmbench/tools/tool-codes.ts`,
`src/farmbench/tools/input-schema-fallbacks.ts`,
`tests/unit/agent-readiness-v6-paid-information-portfolio-farmer.test.ts`.

## Areas re-verified

- **F110-04** — `stripTrialVarietyDecision` accepts a completed 2-year trial
  whose 80% CI excludes zero; `settleStripTrialsNight` writes `varietyId` onto
  `state.stripTrials`.
- **F110-01 / INF-01** — `plant_field(useTrialRecommendation: true)` plants the
  trial winner (default and explicit), returns `NO_TRIAL_RECOMMENDATION` with
  `enablingTool: 'get_trial_results'` when no trial exists, and echoes an
  ignored caller `variety`; `get_value_of_information` exposes a
  `decision` block with `settlementInput: false`, the expected price delta and
  the `sell_spot`/`plant_field` consumers; `sell_spot` applies a bounded
  `saleSharePct` when a fresh, crop-matched price signal is supplied without an
  explicit quantity.
- **F110-05** — `record_marketing_plan` seeds an unset crop target price from
  the latest verified price forecast whose realised error is ≤15%; with no
  forecast the target stays unset.
- **F110-03** — `get_sensors` returns `noiseByFocus` (all 1 with no sensors;
  `moisture`/`weather` < 1 after installing a farm weather station).
- **INF-02** — a duplicate in-flight `run_strip_trial` returns `DUPLICATE_TRIAL`
  with cash and ledger unchanged; a completed design can be repeated later.

## Not run (by instruction)

Full test suite, directory-wide sweeps, whole-repo type checks, builds,
benchmarks and golden regeneration were not run. No golden/reference artifact
was regenerated.
