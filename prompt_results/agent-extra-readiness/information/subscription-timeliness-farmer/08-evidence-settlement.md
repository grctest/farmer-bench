# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that paid fidelity/timeliness landed, or is the mechanic cosmetic?

## Documented contract

`lat.md/scoring` / `README.md`: NAV at year end, deterministic replay, both holding and forced-liquidation marks. `lat.md/information-programs.md#Advice and rumours` / `lat.md/tool-catalog.md`: `get_info_value` is the value-of-information readout (interval coverage across weather and price forecasts, plus a read-only realized price). `lat.md/design-decisions.md#Evidence over claims`: publication requires collected artifacts, not prose.

## Traced evidence surfaces (all live)

- **Self-comparison before/after subscription:** `get_advice` publishes `observationFidelity`, `marketSensorMultiplier`, `errorBandBeforeSensor`, `costCents`, `publishedCostCents`, `subscriptionWaiver`, and `lagDays` vs `publishedLagDays` (info-advice.ts lines 736–777). `get_subscriptions` publishes active records, the full `SUBSCRIPTION_CATALOG`, combined `noiseMultiplier` and per-source `sourceNoiseMultipliers` (info-economy.ts lines 599–620). `get_info_value` publishes `subscriptions` and forecast calibration / `intervalCoverage` (info-value.ts lines 139–163). These let an agent compare noise, lag and fee before vs after paying.
- **Persisted landing:** `adviceReads` store the changed `value`/`errorBand` (info-advice.ts 723); `deliveredSignals` store the decision-usable value after `advanceAdviceNight` (`market-advice.ts` 381–438), which runs every Night (`finance-system.ts` line 185). Scouting records persist the tightened observation (`info-economy.ts#createScoutingRecord` 698–705; `field-work.ts` 874+). Both survive to scoring.
- **Settlement effect:** the tightened price signal bounds `sell_spot` (`adviceSalePriceMultiplier`) and the tightened storm/heat signal gates work orders (stage 7) — both feed cash/NAV.
- **Invariant protection:** `assertSubscriptions` (invariants-community.ts 300–341) rejects forged records; the 365-day term is inclusive (`createActiveSubscription`, info-subscriptions.ts 103–124, `infoNotExpired`), so a paid year actually lasts 365 days.

## What works

Across a 365-day deterministic year the subscription's effects are observable and settled: the noise multiplier and lag reduction are published, the changed readings and delivered signals are persisted, and they reach bounded decisions and NAV. The suspected cosmetic seam is **not confirmed**.

## What is broken / missing

- **F1 (MEDIUM)** remains the one place where a paid subscription-adjacent reading has no landing: weather topics from non-`paid_weather_service` sources never stage a decision-usable signal (stages 5 and 7).
- **F3 (LOW)** — the prepaid asset is not carried on the balance sheet, so the year's NAV evidence understates unexpired subscription value mid-season.
- **F2 (LOW)** — timeliness benefit is not on the primary evidence/orientation surface.
- **No fixed-seed probe:** per operator instruction, a `--seed 1` dispatcher probe was not run. This document therefore reports static evidence only and does not claim a measured numeric before/after delta. The live caller chains are sufficient to classify the mechanic as functional; a probe would strengthen the numeric claim but is out of scope here.

## How to fix / confirm

Apply F1–F3 from findings-and-fixes.md. To confirm numerically when probes are allowed, run `--seed 1`, call `get_advice(sourceId='market_analyst', topic='price')` before and after `subscribe(subscriptionId='market_news')` and diff `observationFidelity`, `errorBand`, `lagDays`, `costCents`; then advance to Night and confirm `signalRef` resolves via `get_advice(signalRef=...)` with the tighter value. That probe is deliberately not executed in this audit.
