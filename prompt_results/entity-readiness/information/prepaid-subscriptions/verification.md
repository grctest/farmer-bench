# Verification — Prepaid information subscriptions — current-source re-audit

## Method

Direct reads of `src/farmbench/**` plus the relevant `lat.md/information-programs.md`, `lat.md/catalog-domains.md`, `lat.md/plan-prompts.md` and root docs. No `bun test`, check chain, model provider or fixed-seed dispatcher probe was authorized.

Seed **7**, ruleset `standard`, opening: default farm with irrigable fields and cash, horizon **365 days / 1,460 ticks**. Evidence labels: **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/**`, `README.md`, `CHANGELOG.md`; **runtime-probed** = none (no dispatcher probe authorized); **historical** = prior audit folders. No `bun test`, check chain or model provider was run. Runtime **not re-probed**; economic viability is therefore **Not verifiable**.

## Claim re-verification

| ID | Severity | Claim | Result | Evidence class |
|---|---|---|---|---|
| PS-01 | Low | Expired subscription records accumulate against the cap | reproduced | source-verified |
| PS-02 | Low | Expired feed benefit ends without a renewal hint on the advice path | reproduced | source-verified |
| PS-03 | Verdict-level | Economic viability is not verifiable without an authorized probe | reproduced | source-verified |

## Previously claimed / anticipated gaps that do not reproduce

| ID | Claim | Result | Evidence class |
|---|---|---|---|
| RESOLVED-S1 | All four feeds are live and coverage-scoped | resolved — not raised | source-verified |
| RESOLVED-S2 | Lag and visit cost are coverage-scoped and wired | resolved — not raised | source-verified |
| RESOLVED-S3 | Duplicate active purchase and truth disclosure are handled | resolved — not raised | source-verified |

## Source symbols checked

`engine/info-sensors.ts#SENSOR_CATALOG/#sensorDefinition/#createInstalledSensor/#sensorNoiseMultiplier/#sensorKindsForFocus/#scoutingSensorMultiplier/#marketSensorMultiplier/#sensorResidualCents`; `engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG/#subscriptionDefinition/#createActiveSubscription/#activeSubscriptions/#hasActiveSubscription/#adviceSubscriptionMultiplier/#advisedLagDays/#advisedVisitCostCents`; `tools/registry/info-economy.ts#buy_sensor/#get_sensors/#subscribe/#get_subscriptions/#scout_field_visit`; `tools/registry/info-advice.ts#infoAdviceToolEntries`; `tools/registry/info-records.ts#toSensorState`; `engine/strip-trials.ts#createStripTrialRecord/#stripTrialEstimate/#stripTrialVarietyDecision/#settleStripTrialsNight`; `engine/market-advice.ts#adviceSalePriceMultiplier/#ADVICE_SALE_PRICE_CAP_BPS`; `engine/scoring.ts#sensorCapitalCents`.

## What source reads can and cannot prove

Source reads prove catalog authority, gate structure, the presence/absence of callers and single-posting structure. They cannot prove a dispatcher path succeeds at runtime, that a 365-day season reaches terminal state, or that the entity is profitable; those remain **not re-probed**.
