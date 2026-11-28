# Stage 5 — Advice fidelity

Owned sensors tighten `get_advice` fidelity for weather and price topics. **Works.** [source-verified]

- `get_advice` selects `weatherSensorMultiplier(info.sensors, current)` for weather topics and `marketSensorMultiplier(...)` for price, then folds into `fidelityMultiplier` (`src/farmbench/tools/registry/info-advice.ts:430-454`).
- That multiplier scales the noise draw (`:465-481`) and narrows the published `errorBand` inside `adviceObservation` (`src/farmbench/engine/info-network.ts:335-344`). `publishedForecast` also tightens intervals by the same multiplier (`info-advice.ts:153-178`).
- Verdict: the suspected "tightened multiplier never reaches advice" seam is fixed; both value and band change.
