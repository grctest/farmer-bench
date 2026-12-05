# 110 — Verification

Method: read/grep/`lat_locate` only. No bash/shell, tests, lint, typecheck, `lat check`, scripts, or providers. Runtime **not re-probed**.

## Grep-verified symbols/callers (`src/**`)

- Purchases: `sensorNoiseMultiplier` (`info-sensors.ts:185`), `duplicateActiveSensor:171`, `publishedSensorNoiseMultiplier:101` (caller `sensor-irrigation.ts:187` only — informational), `subscriptionNoiseMultiplier` (`info-subscriptions.ts:158`), `pruneExpiredSubscriptions:138` (caller `info-economy.ts:469`), `adviceQualityMultiplier` (`info-network.ts:398`, callers `info-advice.ts:531`, `quote.ts:72`).
- Trial: `settleStripTrialsNight` (`strip-trials.ts:328`) ← `finance-system.ts:203`; `stripTrialVarietyDecision:248` ← only `settleStripTrialsNight:345`; `recommendedVarietyId` — only inside `strip-trials.ts` (no planting consumer).
- Advice→price: `adviceSaleDecision` (`market-advice.ts:458`) ← `info-advice.ts:302`, `markets-tool-sell-spot.ts:152`, `registry-work-orders.ts:587`; `adviceSalePriceMultiplier:496` ← `markets-tool-sell-spot.ts:630`; `adviceHtaDecision:650` ← `marketing-contracts.ts:742`.
- Forecast: `createForecastSubmission/forecastCalibrationReport` (`marketing-plan.ts:303,402`) ← `info-economy.ts:1163,1192,1241`, `info-value.ts:136`.
- NAV: `sensorResidualCents` (`info-sensors.ts:254`) ← `scoring.ts:237`.

## Not run / not claimed

No test/lint/typecheck/check/provider/dispatcher probe executed; proposed regressions are proposals. Break-even figures are source-derived arithmetic from catalog constants, labelled as such.
