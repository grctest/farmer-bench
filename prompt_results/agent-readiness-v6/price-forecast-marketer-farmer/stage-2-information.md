# Stage 2 - Information (advice, sensors, subscriptions, value of information)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_advice` in `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`; `buy_sensor`, `subscribe`, `get_subscriptions` in `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`; `get_value_of_information` in `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`. |
| Reachable | pass | No herd/animal prerequisite; `buy_sensor`/`subscribe` require cash, and a zero-cost read is explicitly not blocked by negative cash. |
| Executed | pass | Handlers debit cash and persist sensors/subscriptions; paid reads stage a delayed signal with `dueAt`. |
| Effective | pass | `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` and `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier` narrow the noisy read; a delivered price signal may move a `sell_spot` quote only inside the published `ADVICE_SALE_PRICE_CAP_BPS` band, and basis/HTA signals feed `adviceBasisLockDecision`/`adviceHtaDecision` rather than a caller price. |
| Observable / recoverable | pass | The immediate read is marked `decisionUsable=false`; only the signal delivered at `dueAt` is decision-usable. Rows publish `expiresAt`, `signalExpiry`, `capBps`, source accuracy and `standingEffect: none`. |
| Settled / durable | pass | Fees post to cash; `state.info` records are bounded by `MAX_ROUND5_ENTRIES` in `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState`. |
| Repeatable / economical | pass (technical) | Identical source/topic reads on one crop-year day are deduped; an active `market_news` subscription waives the analyst visit fee from state, not a caller flag. Profitability is stage 7. |

## Trace

- Public tools: `get_advice {topic, source?, sourceId?, signalRef?, adviceReadId?}`, `buy_sensor`, `subscribe`, `get_subscriptions`, `get_value_of_information`.
- Registration: the three registry modules above; `get_value_of_information` is order 85.5 in `info-value.ts`.
- Handler: `infoAdviceToolEntries`, `infoEconomyToolEntries`, `infoValueToolEntries`.
- Engine: `src/farmbench/engine/info-network.ts#adviceObservation`, `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier`, `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier`; current owners also include `#publishedSensorNoiseMultiplier`, `#duplicateActiveSensor` and `#pruneExpiredSubscriptions`.
- Night caller: delivered signals are consumed by sale/contract gates (`adviceBasisLockDecision`, `adviceHtaDecision`) and by the work-order weather gate.
- Persisted state: `state.info` (sensors, subscriptions, staged signals), validated by `assertSensingMarketingWaterState`.
- Observation/alert: advice rows published through `src/farmbench/engine/observe.ts#buildObservation`.
- Ledger/NAV: fees debit cash; no NAV asset is created.
- Exact symbols: `infoAdviceToolEntries`, `infoEconomyToolEntries`, `infoValueToolEntries`, `adviceObservation`, `sensorNoiseMultiplier`, `subscriptionNoiseMultiplier`.

## Notes

`get_value_of_information` is deliberately descriptive: it summarizes the portfolio and costs and does not price a specific decision. That is acceptable for this persona because the actual decision link runs through the staged price signal and its cap, not through this readout.
