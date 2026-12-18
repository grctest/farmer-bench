# Stage 7 — Settlement diff

**Question:** does that changed decision land in cash, NAV or a different lot, yielding measurable ROI rather than net cost?

Docs: `lat.md/finance.md#Ledger`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/information-programs.md#Sensors and subscriptions`, `lat.md/finance-night.md#Night finance internals#Settlement trust boundaries`.

## What works — settlement path exists

- Irrigation depth from `schedule_irrigation` becomes an `irrigate_field` work order; the scheduler applies water (`src/farmbench/engine/scheduler/index.ts#runScheduler`) and crop growth/yield/quality settle at harvest, which reaches `crop_sales` cash through the market system. The chain is mechanical from `advice.advisedMm` to a priced effect.
- Spray admissibility changes whether a `spray_field` order is created; harvest books that profile's cost and efficacy through `src/farmbench/engine/pests.ts#pestSettlementEconomics` (cited in `lat.md/precision-agronomy.md#Pest pressure`), so the decision changes quality/cash, not just a notice.
- An advice-led `sell_spot` uses `adviceSalePriceMultiplier` to move the quote by at most `ADVICE_SALE_PRICE_CAP_BPS = 100` (1%), and the ledger memo records `signalRef`/`topic`/`value±errorBand` (`market-advice.ts#adviceSaleMemo`), so the cash delta is attributable.
- NAV reads the same ledger: `src/farmbench/engine/scoring.ts#computeNav` and `#scoreFarmRun`; installed sensors are priced by `sensorResidualCents` at or below cost, so `buy_sensor` is NAV-neutral at purchase rather than minting value.

## What is broken / missing for an AI agent

- **The sign and size of ROI are not measured anywhere.** Purchase prices are large and immediate: sensors 12,000–65,000¢ (`info-sensors.ts#SENSOR_CATALOG`), subscriptions 18,000–60,000¢ (`info-subscriptions.ts#SUBSCRIPTION_CATALOG`), scouting 1,500¢ + 25¢/acre (`scouting.ts#SCOUTING_BASE_FEE_CENTS`), strip trials 5,000¢ + 40¢/acre/replicate (`strip-trials.ts`). The settlement effects are bounded (irrigation advice error ≤ `BASE_MOISTURE_ERROR_MM=12mm`, advice sale ≤1%, spray is an admissibility gate). Whether the paid arm beats the unpaid arm on cash/NAV after one 365-day season is an open empirical question.
- `subscribe`/`scout_field_visit`/`run_strip_trial` expense the full price at purchase (`info-common.ts#payCash` → `professional_fees`), while the benefit accrues over the season; `buy_sensor` capitalizes at purchase and its residual is written down at expiry. An A/B that compares only terminal NAV without amortizing prepaid subscriptions compares unlike cash flows.
- No runtime A/B was executed here, so no observed cash/NAV/lot delta is available. This is explicitly a static-source conclusion.

## How to fix

1. Instrument the counterfactual in stage 8 with `metric: 'nav'` and `metric: 'cash'` and publish the delta; only then assert "positive ROI".
2. In the A/B report, disclose purchase timing (`professional_fees` vs `equipment`) and, if comparing like with like, amortize prepaid subscription cost over `durationDays` in the analysis layer (do not change settlement postings).
3. When a probe is authorized, verify the `sell_spot` ledger memo carries the `signalRef` and that terminal NAV differs from baseline by more than the sum of purchase prices before claiming ROI.

No runtime probe was run; this stage is source-verified only.
