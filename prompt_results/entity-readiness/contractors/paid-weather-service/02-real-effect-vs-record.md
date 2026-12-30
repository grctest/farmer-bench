# What it actually does versus what it only records

## Scope

Determine whether advice changes a real work decision or only returns a message.
Verify the handler produces forecasts and work windows that a work-order gate
consumes, that the multiplier chain is applied, and that a low-quality forecast
changes a plant/spray/harvest decision rather than only a displayed label.

## Evidence matrix

| Gate | Public surface / source symbol | What actually happens | Evidence class |
|---|---|---|---|
| Weather truth grounded | `src/farmbench/tools/registry/info-advice.ts#weatherAdviceGround` | `weather`/`frost`/`cold` → `forecastWeatherWithConfidence(seed, day+1, 1, day)`; `heat` → `dailyWeather(seed, day).tMaxC`; `storm` → `workWindowGate(state, 'outdoor').code === 'LIGHTNING_WINDOW'` | source-verified |
| Multiplier chain applied | `info-advice.ts` `get_advice` handler | `fidelityMultiplier = clamp(0.15..1, sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier(source) × adjustedRiskRate(1, knowledgeFlags))` | source-verified |
| Paired components | `info-sensors.ts#weatherSensorMultiplier`, `info-subscriptions.ts#adviceSubscriptionMultiplier`, `info-network.ts#adviceQualityMultiplier`, `info-network.ts#adjustedRiskRate` | all four read persisted state; paid quality = `0.82 - 0.01 = 0.81`, no conflict discount | source-verified |
| Observation perturbed | `info-network.ts#adviceObservation` | `value = truth*(1+bias) + noise*(1-accuracy)*|truth|`, rounded; error band from published parameters only | source-verified |
| Staged paid signal | `info-advice.ts` (`weatherPending`) | only `source.id === 'paid_weather_service'` stages a `PendingAdviceRequest` in `extendedSystems.infoNetwork.weatherSignalRequests` (`signalRef`, `dueAt`, `topicData`) | source-verified |
| Signal delivered | `market-advice.ts#advanceAdviceNight`, called from `finance-system.ts:183` | resolves due requests into `deliveredSignals[signalRef]` with `observation`, `topicData`, expiry | source-verified |
| Work-order gate (frost) | `tools/registry-work-orders.ts#createOperationWorkOrder` | on `operation === 'harvest'`, scans every fresh delivered signal for `topic === 'frost'` and calls `frostHarvestGate({cropId: field.cropStand.cropId, forecastMinC: signal.observation.value, protectedBufferC: frostBufferC(field)})`; refuses `FROST_RISK` with `enablingTool: 'get_advice'` | source-verified |
| Work-order gate (storm) | same | only when the caller passes `signalRef`, refuses `LIGHTNING_WINDOW` when `topicData.storm === true` | source-verified |
| Harvest is reachable | `registry-work-order-harvest.ts#createHarvestWorkOrder` → `createOperationWorkOrder` | the `harvest_field` path routes through the shared gate, so the frost signal is on the live harvest path | source-verified |
| Heat / cold gate | none | `heatRisk`, `coldIndex`, `coldRisk` are published but no consumer gates work (`ADVICE_HEAT_TRIGGER_C = 32` is advisory) | source-verified |
| Plant / spray gate | none from weather advice | frost signal only checked for `operation === 'harvest'`; only `storm` (caller-passed ref) can block plant/spray, and it merely duplicates the cached lightning window | source-verified |

## Trace

`get_advice(source='paid_weather_service', topic='frost')` →
`weatherAdviceGround` grounds truth on tomorrow's seeded forecast minimum →
`adviceObservation` perturbs it by the fidelity-scaled noise →
ledger debit `professional_fees`/`cash` (2,000¢) → `weatherSignalRequests`
stores the request and the same observation is returned as the provisional
read (`decisionUsable: false`) → at the next Night `advanceAdviceNight`
publishes `deliveredSignals[signalRef]` → a later `createOperationWorkOrder`
(harvest) reads the delivered observation, calls `frostHarvestGate`, and can
refuse with `FROST_RISK` → the refusal names `get_advice` and the signal ref.

A lower fidelity multiplier (no paid source quality, no subscription, or a
weather station absent) increases the noise amplitude, so the same seeded truth
can flip the frost verdict; the forecast genuinely drives the verdict, not a
label.

## Outcome

**Partially fails** — one real decision path exists (paid `frost` signal →
harvest refusal), and the multiplier chain is applied. The remaining advertised
decision surface is absent or cosmetic:

- `heat` and `cold` are advisory-only (no work-order gate) — PW-01 residual.
- `storm` only re-encodes the same-day cached lightning window; the gate would
  refuse the same order through `workWindowGateForOrder` regardless, so it adds
  no decision information.
- No paid weather read can enable a decision, only block one; a bad forecast can
  delay a safe harvest and a good one does not unlock anything.
- The free sources never stage a signal at all (PW-02), so "low-quality
  forecast changes a decision" only holds for the paid source.

Evidence class: `source-verified`. Runtime path not re-probed.

