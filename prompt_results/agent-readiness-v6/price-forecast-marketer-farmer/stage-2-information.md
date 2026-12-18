# Stage 2 — Information

**Stage verdict: Fully functional** (technical only; runtime not re-probed).

The agent buys price information, improves its fidelity with hardware/subscriptions, and reads the value of that portfolio. Every step is a live tool with cash and owner-hour charges and a persisted record; no hidden truth or caller-supplied noise is accepted.

## Evidence matrix

| Gate | Evidence | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | `get_advice` (order 54, `'*'`, `readOnly:false`), `buy_sensor` (79), `subscribe` (80), `get_subscriptions` (80.5), `get_value_of_information` (85.5) — one entry each, no placeholders. | `registry/info-advice.ts#infoAdviceToolEntries`, `registry/info-economy.ts#infoEconomyToolEntries`, `registry/info-value.ts#infoValueToolEntries` | source-verified |
| Schema | `get_advice` has an explicit closed `inputSchema` with `topic`, `source`, `sourceId`, `signalRef`, `adviceReadId`, `read_id`, crop/field/herd ids (`info-advice.ts#247–271`). Others use generated closed schemas; `sensorId`, `subscriptionId`, `noiseMultiplier` (explicitly rejected), `quantity`, `fieldId` are present in `input-schema-fallbacks.json`. | `info-advice.ts#247`; `input-schema-fallbacks.json` | source-verified |
| Reachable | All phase `'*'`, no prerequisite/domain gate. `get_advice` refuses unknown topic before charging (`INVALID_TOPIC`), unknown source before charging (`UNKNOWN_ID`), insufficient cash and excess owner hours with named enabling tools. | `info-advice.ts#345–360,436–510` | source-verified |
| Executed | Paid read posts a balanced ledger entry (`professional_fees`/`cash`), charges owner hours, records a `AdviceRead`, and stages a delayed request. `buy_sensor`/`subscribe` debit cash, add hours, persist records. | `info-advice.ts#628–693`; `info-economy.ts#367–409,554–567`; `engine/ledger.ts#postLedgerEntry` | source-verified |
| Effective | Noise shrinks by published multipliers floored at 0.15; `adviceObservation` omits hidden `truth`; source accuracy/bias/conflict discount applied; lag reduced only by subscriptions that cover the source; fee waived only for covered sources. | `engine/info-network.ts#adviceObservation` (429–468), `#adviceQualityMultiplier`; `engine/info-sensors.ts#sensorNoiseMultiplier` (203–220); `engine/info-subscriptions.ts#advisedLagDays` (194–208), `#adviceSubscriptionMultiplier` (256–295); `info-advice.ts#560–603` | source-verified |
| Observable | `sources` array publishes accuracy, bias, cost, lag, conflict flag and `coveredBySubscription`; `get_subscriptions` publishes combined and per-source multipliers with `noiseMultiplierNote`; advice freshness alerts name `get_advice`. | `info-advice.ts#362–378,406–407`; `info-economy.ts#599–620`; `engine/info-state.ts#adviceAlerts` | source-verified |
| Settled/durable | `recordAdviceRead` bounded at `MAX_ADVICE_READS`; `pruneExpiredSubscriptions` and `duplicateActiveSensor` keep active sets bounded; `sensorCapitalCents` carries sensor residual into NAV; `subscribe` prepaid expense reduces NAV with no residual. | `engine/info-state.ts#recordAdviceRead`; `engine/info-subscriptions.ts#pruneExpiredSubscriptions`; `engine/info-sensors.ts#duplicateActiveSensor`; `engine/scoring.ts#sensorCapitalCents` (362–380) | source-verified |

## Complete trace

| Public tool / action | `get_advice topic=price source=market_analyst`; `buy_sensor sensorId=market_terminal`; `subscribe subscriptionId=market_news`; `get_subscriptions`; `get_value_of_information`. |
|---|---|
| Exact schema | See matrix. `subscribe` explicitly rejects caller `noiseMultiplier`/`noise_multiplier` (`info-economy.ts#477–489`). |
| Registration & availability | Phase `'*'`, domain `observe`, no prerequisites; `get_advice` marked non-read-only because it charges cash. |
| Handler | `info-advice.ts#274–757`; `info-economy.ts#281–409,475–580,592–621`; `info-value.ts#86–211`. |
| Engine mutation | Ledger `professional_fees`/`cash`; `adviceRequestKeys`, `pendingAdviceRequests`, `adviceReads`; `info.sensors`, `info.subscriptionRecords`, `state.sensors`. |
| Scheduler/Night caller | `advanceAdviceNight(next, ctx.clock)` in `engine/finance-system.ts#185` materializes delivered `PriceSignal`s; `MAX_DELIVERED_ADVICE_SIGNALS` bounds the map. |
| Persisted state & invariants | `InfoEconomyExtension` seam; `infoDate`/`infoNotExpired` 365-day algebra; advice read cap. |
| Observation/alert | `get_value_of_information` publishes sensors, subscriptions, scouting, trial estimates, forecast calibration and enabling tools/prices; `get_advice` publishes stale-read alerts. |
| Ledger/NAV settlement | Cash debited at purchase/visit; sensor residual counted at or below catalog cost; subscription and advice fees are expenses. |
| Evidence class | source-verified (static). Runtime not re-probed. |

## Notes

- Price advice is **not corn-only**: `get_advice` reads `crop_id`, and `adviceTopicTruth` resolves `marketCrop(subjectId ?? 'corn')` for price/basis/HTA/options/supply_shock (`engine/market-advice.ts#232–310`). Historical concern resolved. [source-verified]
- `market_news` covers `market_analyst` (fee waiver + lag reduction 1 + 0.65 multiplier), and `market_terminal` supplies a 0.7 market-sensor multiplier; both reach the `fidelityMultiplier` used by `adviceObservation` (`info-advice.ts#545–569`). [source-verified]
- No finding is raised in this stage; the economic consequence of the published +10% analyst bias is raised as PFM-12 in Stage 7.
