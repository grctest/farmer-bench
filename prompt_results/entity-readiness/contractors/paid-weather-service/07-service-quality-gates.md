# Service quality and gates

## Scope

Verify the accuracy/bias draw and each multiplier are applied and that a poor
roll or a low sensor multiplier degrades the forecast. Check that heat/cold
indices and storm/frost alerts feed a real work-window gate rather than only a
notice, and that a false forecast has a defined consequence.

## Evidence matrix

| Gate | Public surface / source symbol | Verified behaviour | Evidence class |
|---|---|---|---|
| Accuracy/bias draw | `info-network.ts#adviceObservation` | `value = truth*(1+bias) + noise*(1-accuracy)*|truth|`; `errorBand` from published parameters only (no realized draw leaked) | source-verified |
| Noise scaling | `info-advice.ts` `get_advice` | `noise = (uniform('advice', day, source) * 2 - 1) * fidelityMultiplier * (1 + lagDays*0.15)` | source-verified |
| Fidelity degrades forecast | `info-advice.ts` | lower `fidelityMultiplier` (no station, no subscription, poor source) → smaller noise → tighter error band; higher → more noise | source-verified |
| Frost work gate | `registry-work-orders.ts#createOperationWorkOrder` | harvest is refused `FROST_RISK` when any fresh delivered frost signal's `observation.value` fails `frostHarvestGate` for the field's crop | source-verified |
| Storm work gate | same | refused `LIGHTNING_WINDOW` only when the caller passes a fresh `storm` signal ref; the truth is the purchase-day cached `workWindowGate(state,'outdoor')`, so it duplicates the existing window gate | source-verified |
| Heat gate | none | `heatRisk` boolean and `ADVICE_HEAT_TRIGGER_C = 32` are published; no work order, labour or scheduler path consumes them | source-verified (PW-01) |
| Cold gate | none | `coldIndex`, `coldThresholdC`, `coldRisk` published; no consumer | source-verified (PW-01) |
| Published frost verdict | `info-advice.ts` `weatherAdviceGround('frost')` | `topicData.frostGate` is computed from the unperturbed forecast point and the first cropped field's crop; the harvest gate uses the noisy observation and the target field's crop → can disagree (PW-19) | source-verified |
| False forecast consequence | `registry-work-orders.ts` | a false-positive frost signal refuses harvest with `FROST_RISK` and `enablingTool: get_advice`; the agent must re-buy, override, or wait | source-verified |
| Free source quality visible | `get_advice` free report | `observationFidelity` (`0.81` paid, `0.76` bulletin, `0.47` coffee) plus `accuracy` / `bias` published | source-verified |

## Analysis

- The accuracy/bias and multiplier chain are genuinely applied: a paid read
  without hardware has fidelity `0.81`; adding the weather station and premium
  subscription lowers it, tightening the error band and the noise.
- The frost gate is the one index/alert that reaches a real work-window gate.
- Heat and cold have no gate at all, and the storm gate has no incremental
  signal because the work window already blocks lightning.
- Because `get_weather_forecast` (free) already exposes next-day point forecasts
  with intervals, the paid signal's only extra effect is being able to flip the
  harvest frost gate.

## Outcome

**Partially fails** — the quality chain works and the frost gate is live; heat,
cold and the storm topic do not provide a working gate (PW-01), and the
published frost verdict can disagree with the gate (PW-19).

Evidence class: `source-verified`. Runtime path not re-probed.

