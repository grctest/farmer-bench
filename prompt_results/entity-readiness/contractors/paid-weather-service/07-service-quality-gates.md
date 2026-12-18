# Stage 7 - Service quality and gates

**Gate (Effective):** the accuracy/bias draw and each multiplier are applied, and heat/cold indices and storm/frost alerts feed a real work-window gate rather than only a notice; a false forecast has a defined consequence.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Accuracy/bias draw applied | `adviceObservation` pulls truth toward `bias` and adds `noise × (1-accuracy)` (`src/farmbench/engine/info-network.ts:429-468`); noise = seeded `uniform × fidelity × staleness` (`src/farmbench/tools/registry/info-advice.ts:580-603`) | source-verified |
| Sensor/subscription/quality/knowledge multipliers applied | `fidelityMultiplier` product, clamped `[0.15,1]` (`info-advice.ts:560-569`); band tightened by `publishedForecast` (`:186-211`) | source-verified |
| Low sensor/subscription degrades the read | Multipliers below 1 widen the band through `fidelity` in `adviceObservation` and narrow `publishedForecast` bands proportionally; a high-fidelity paid read is sharper than a bare one | source-verified |
| Storm feeds a real gate, conditionally | `LIGHTNING_WINDOW` refusal requires the caller to pass a fresh delivered storm `signalRef` (`src/farmbench/tools/registry-work-orders.ts:1008-1057`); without it, only the cached work-window gate applies (`:1058-1074`) | source-verified |
| Frost feeds a real harvest gate | Fresh paid read with gated `minTempC` blocks with `FROST_RISK` and `enablingTool: get_advice` (`registry-work-orders.ts:1075-1106`) | source-verified |
| **Storm gate mis-thresholds a noisy scalar** | Paid storm truth is 0 or 1 (`info-advice.ts:110-121`), then re-observed as `1.01 + noise×0.18` (`info-network.ts:442-446`). At fidelity 0.81 the rounded value is `< 1` whenever `uniform×2-1 < ≈ -0.069` — roughly 47% of the noise range — so a true storm can fail the `>= 1` gate (`registry-work-orders.ts:1042-1045`) | source-verified |
| **Heat is advisory-only** | `heatRisk = value >= ADVICE_HEAT_TRIGGER_C` is placed in `adviceSignalView`, explicitly `advisoryOnly: weatherSignal.topic === 'heat'`; no work-order code refuses on heat (`registry-work-orders.ts:1014-1040`). `ADVICE_HEAT_TRIGGER_C = 32` is module-private (`info-advice.ts:88`) | source-verified |
| **Cold has no gate or index** | `cold` is a `WEATHER_ADVICE_TOPICS` member (`info-advice.ts:74-80`) but is absent from the `weatherSignal` selection (`registry-work-orders.ts:1008-1013`) and publishes no cold index; its only output is a point min-temp forecast | source-verified |
| False forecast consequence defined | A false paid frost read can block a benign harvest (frost gate uses raw `minTempC`, not seeded truth); a false-negative storm read lets work proceed unless the independent cached lightning gate fires — there is no compensation or notification of the error | source-verified |
| `heatRisk` uses today's max, not a work-window forecast | `weatherAdviceGround` heat truth is `dailyWeather(seed, day).tMaxC` with no forecast horizon (`info-advice.ts:122-127`), unlike frost/cold/weather which use `forecastWeatherWithConfidence` | source-verified |

## Trace

- **Public tool/action and exact schema:** `get_advice` result fields `observation`, `forecast`, `frostGate`, `frostRequiresOverride`, `frostQualityRisk`, `storm`, `workWindowCode`, `heatRisk`, `observationFidelity`; work-order callers pass `signalRef`.
- **Registration/availability predicate:** as stage 1.
- **Handler:** `weatherAdviceGround` (`:104-153`), `publishedForecast` (`:186-211`), `createOperationWorkOrder` gates (`registry-work-orders.ts:987-1106`).
- **Engine mutation:** none in the gate itself; work orders are refused with unchanged state.
- **Scheduler/Night caller:** delivered storm signal from `advanceAdviceNight`; frost reads are immediate (no night wait).
- **Persisted state and invariants:** `adviceReads[].minTempC` carries the frost decision variable; not schema-validated (stage 13).
- **Observation/alert:** `workWindowAlerts`, `adviceAlerts`, `storm`/`heatRisk` result fields.
- **Ledger/NAV settlement:** no charge on a gate refusal; fee already posted at purchase.
- **Exact source symbols:** `adviceObservation`, `publishedForecast`, `frostHarvestGate`, `assertFrostHarvestGateParity`, `workWindowGate`, `LIGHTNING_WINDOW`, `FROST_RISK`, `ADVICE_HEAT_TRIGGER_C`.
- **Evidence class:** source-verified; no dispatcher replay.

## Assessment

**Partial.** Accuracy/bias and all four multipliers are genuinely applied to the observation and band, and storm/frost have real work-order consequences. But the storm threshold discards fidelity in a way that frequently hides a true storm, heat and cold never gate despite the advertised "storm/heat/frost" decision-usable signal, and the frost decision variable is the raw forecast rather than the fidelity-scaled observation. See PW-H1, PW-H2, PW-H3, PW-H4.
