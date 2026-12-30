# Stage 3 — Noise reduction authority

## Scope

`marketSensorMultiplier` tightens advice error only for covered market sources, never for hidden prices or a caller override.

## Engine authority

| Item | Detail | Source |
|---|---|---|
| Multiplier entry | `marketSensorMultiplier(sensors, current)` = `sensorNoiseMultiplier(sensors, ['market_terminal'], null, current)` | `src/farmbench/engine/info-sensors.ts:260-265` |
| Core combiner | loops active sensors, keeps only allowed kinds, skips field-scoped records when `fieldId` differs (family = `null`), dedupes by `sensorId:fieldId`, multiplies and clamps to `0.15..1` | `info-sensors.ts:203-220` |
| One terminal value | with one active farm-wide `market_terminal`, multiplier = `0.7` | `info-sensors.ts:84-95` |
| No hidden truth | `adviceObservation` computes `value` and a coarse `errorBand` from published `accuracy`/`bias` and the fidelity-scaled noise, never the realized noise draw; `truth` is omitted from the published observation | `src/farmbench/engine/info-network.ts:432-471` |

## Wiring in `get_advice`

`src/farmbench/tools/registry/info-advice.ts` (`get_advice` handler):

1. `sensorMultiplier` at lines 577-583:
   - weather topics → `weatherSensorMultiplier(...)`
   - `topic === 'price'` → `marketSensorMultiplier(...)`
   - every other topic → `1`
2. `fidelityMultiplier = max(0.15, min(1, sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier(source.id) × adjustedRiskRate(1, knowledgeFlags)))` (lines 588-601).
3. `noise = uniform(...) × fidelityMultiplier × stalenessMultiplier` (lines 607-621); `adviceObservation(source.id, truth, noise, fidelityMultiplier)` (line 627).
4. Response publishes `observationFidelity`, `marketSensorMultiplier`, and for `topic === 'price'` the `errorBandBeforeSensor` / `errorBandAfterSensor` pair (lines 824-840).
5. The staged request carries `noise` and `fidelity` (`makePendingAdviceRequest`), and `advanceAdviceNight` recomputes `adviceObservation` with the stored fidelity on the due day, so the delivered signal keeps the tighter band (see stage 4).

## "Only for covered market sources"

- The multiplier is applied to the `price` topic for any published source; it is not gated by source identity, but every price-topic read is a grounded market price read (`adviceTopicTruth` `price` branch), so this is the intended coverage.
- Basis, HTA, options, and supply-shock reads are all valid `marketTopic`s (`ADVICE_TOPICS`) but receive `sensorMultiplier = 1` because of the `topic === 'price'` condition. Two of those (`basis`, `hta`) are decision-usable contract rails (`adviceBasisLockDecision`, `adviceHtaDecision`), so the terminal cannot tighten those market decisions. This is F6.
- Weather/crop topics correctly get no market-terminal multiplier: `sensorKindsForFocus` excludes `market_terminal` for scouting and moisture (`info-sensors.ts:223-234`), and `sensorLive` in irrigation advice only accepts `soil_probe`/`soil_moisture`/`weather_station` (`src/farmbench/engine/sensor-irrigation.ts:191-205`).
- No caller argument can set the multiplier or fidelity: `get_advice` validates a closed set of keys (`source`, `topic`, `crop_id`, `signalRef`, `adviceReadId`, …) and the handler reads only those (`info-advice.ts:279-309`). A forged fidelity value has no path.

## Evidence matrix

| Claim | Evidence class | Source symbol |
|---|---|---|
| `marketSensorMultiplier` returns 0.7 for one farm-wide terminal and 1 with none | source-verified | `src/farmbench/engine/info-sensors.ts#marketSensorMultiplier` |
| The multiplier feeds the advice `fidelityMultiplier` and the error band | source-verified | `src/farmbench/tools/registry/info-advice.ts:577-601,827-840` |
| A terminal-derived read never publishes hidden truth (band from published params) | source-verified | `src/farmbench/engine/info-network.ts#adviceObservation` |
| No caller override of sensor fidelity exists | source-verified | `src/farmbench/tools/registry/info-advice.ts:279-309` |
| `marketSensorMultiplier` appears in the response for every advise read | source-verified | `info-advice.ts:827` |
| Noise band tightens only for `topic === 'price'` | source-verified | `info-advice.ts:577-583` |

## Findings touching this stage

- **F6 (Medium)** — market-terminal coverage stops at the `price` topic; `basis`/`hta` (decision-usable) and `options`/`supply_shock` reads see no noise reduction.

## Outcome

Noise-reduction authority is **partially functional**: the price-advice path is source-verified and cannot be forged or leak truth, but the terminal's fidelity benefit is not wired to the other market-topic reads.

