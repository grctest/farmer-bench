# Verification — Market data terminal (`market_terminal`) — current-source re-audit

## Method

Direct reads of `src/farmbench/**` plus the relevant `lat.md/information-programs.md`, `lat.md/catalog-domains.md`, `lat.md/plan-prompts.md` and root docs. No `bun test`, check chain, model provider or fixed-seed dispatcher probe was authorized.

Seed **7**, ruleset `standard`, opening: default farm with irrigable fields and cash, horizon **365 days / 1,460 ticks**. Evidence labels: **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/**`, `README.md`, `CHANGELOG.md`; **runtime-probed** = none (no dispatcher probe authorized); **historical** = prior audit folders. No `bun test`, check chain or model provider was run. Runtime **not re-probed**; economic viability is therefore **Not verifiable**.

## Claim re-verification

| ID | Severity | Claim | Result | Evidence class |
|---|---|---|---|---|
| MD-01 | Medium | Duplicate farm-wide terminal installs are not refused | reproduced | source-verified |
| MD-02 | Low | Terminal benefit is not observable as a marginal band | reproduced | source-verified |
| MD-03 | Low | Residual valuation depends on a public-kind alias | reproduced | source-verified |
| MD-04 | Verdict-level | Economic viability is not verifiable without an authorized probe | reproduced | source-verified |

## Previously claimed / anticipated gaps that do not reproduce

| ID | Claim | Result | Evidence class |
|---|---|---|---|
| RESOLVED-S1 | Noise reduction authority is live and source-bound | resolved — not raised | source-verified |
| RESOLVED-S2 | A terminal-derived signal reaches a real sale decision | resolved — not raised | source-verified |
| RESOLVED-S3 | Purchase and residual cannot mint NAV | resolved — not raised | source-verified |

## Source symbols checked

`engine/info-sensors.ts#SENSOR_CATALOG/#sensorDefinition/#createInstalledSensor/#sensorNoiseMultiplier/#sensorKindsForFocus/#scoutingSensorMultiplier/#marketSensorMultiplier/#sensorResidualCents`; `engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG/#subscriptionDefinition/#createActiveSubscription/#activeSubscriptions/#hasActiveSubscription/#adviceSubscriptionMultiplier/#advisedLagDays/#advisedVisitCostCents`; `tools/registry/info-economy.ts#buy_sensor/#get_sensors/#subscribe/#get_subscriptions/#scout_field_visit`; `tools/registry/info-advice.ts#infoAdviceToolEntries`; `tools/registry/info-records.ts#toSensorState`; `engine/strip-trials.ts#createStripTrialRecord/#stripTrialEstimate/#stripTrialVarietyDecision/#settleStripTrialsNight`; `engine/market-advice.ts#adviceSalePriceMultiplier/#ADVICE_SALE_PRICE_CAP_BPS`; `engine/scoring.ts#sensorCapitalCents`.

## What source reads can and cannot prove

Source reads prove catalog authority, gate structure, the presence/absence of callers and single-posting structure. They cannot prove a dispatcher path succeeds at runtime, that a 365-day season reaches terminal state, or that the entity is profitable; those remain **not re-probed**.

## Renewal verification

Renewed 2026-11-30. Evidence used (source reads only):

- `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`
- direct reads of the current named symbols in `src/farmbench` (files listed below); caller searches confirming each named authority has a live production caller; checks of the exported tool schema / `fallbackArgKeysFor` where an argument-exposure gap is claimed.
- Result: 1 resolved finding group(s), 1 still open (MD-01/YM-02).
- No runtime provider, `bun test`, full check chain or fixed-seed dispatcher was run; no PASS is an observed runtime outcome.
