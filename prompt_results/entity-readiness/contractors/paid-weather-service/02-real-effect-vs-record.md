# Stage 2 - What it actually does versus what it only records

**Gate (Effective):** the intended risk/economic variable changes; dependent reads and gates consume persisted state rather than caller labels. A low-quality forecast must change a plant/spray/harvest decision, not just a displayed label.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Weather truth is seeded, not a cash scalar | `weatherAdviceGround` derives truth from `workWindowGate` (storm), `dailyWeather(...).tMaxC` (heat), and `forecastWeatherWithConfidence(...).point.tMinC` (frost/cold/weather) (`src/farmbench/tools/registry/info-advice.ts:104-153`) | source-verified |
| Fidelity chain is computed from state | `fidelityMultiplier = clamp(0.15,1, sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier(source.id) × adjustedRiskRate(1, knowledgeFlags))` (`info-advice.ts:545-569`); `adjustedRiskRate`'s own doc says its live consumer is advice fidelity only (`src/farmbench/engine/info-network.ts:644-656`, `:659-672`) | source-verified |
| Fidelity tightens the published band | `publishedForecast` narrows every p10/p50/p90 by `fidelityMultiplier` (`info-advice.ts:186-211`, `:604-608`); observation band uses the same fidelity (`info-network.ts:429-468`) | source-verified |
| Immediate read is explicitly not a decision input | `decisionUsable: false`, `provisional: true` on purchase (`info-advice.ts:744`, `:761`); only a delivered signal can move settlement, and `adviceSalePriceMultiplier` returns 1 for non-price topics (`src/farmbench/engine/market-advice.ts:521-526`) | source-verified |
| Storm changes a real work decision (when a `signalRef` is supplied) | `createOperationWorkOrder` refuses with `LIGHTNING_WINDOW` + `enablingTool: get_advice` when a fresh delivered storm signal has `observation.value >= 1` (`src/farmbench/tools/registry-work-orders.ts:1008-1057`) | source-verified |
| Frost changes a real harvest decision | A fresh paid read with `minTempC` that trips `frostHarvestGate` blocks the generic work order with `FROST_RISK` + `enablingTool: get_advice` (`registry-work-orders.ts:1075-1106`) | source-verified |
| **Fidelity does not drive the frost decision** | The gate reads `read.minTempC`, set from `weather.forecast.point.tMinC` — the raw forecast point *before* the bias/noise/fidelity chain (`info-advice.ts:135`, `:623-625`). The chain only changes `observation.value` and the published band. Low- and high-fidelity reads with the same raw point produce the same frost verdict | source-verified |
| Heat/cold do not change a work decision | `heatRisk` is only a view field with `advisoryOnly: true` (`registry-work-orders.ts:1014-1040`); `cold` is not in the `weatherSignal` selection (`:1008-1013`) and has no gate | source-verified |
| Actual weather already gates frost for free | `harvest_field` derives `frostForecastMinC` from seeded `dailyWeather`/`forwardHarvestForecastMinC` and refuses with `FROST_RISK`; the comment states "Seeded weather is authoritative; a caller forecast cannot clear frost risk" (`src/farmbench/tools/registry-work-order-harvest.ts:506-570`) | source-verified |

## Trace

- **Public tool/action and exact schema:** `get_advice` with `source='paid_weather_service'`, `topic ∈ {weather, heat, cold, storm, frost}`; result fields `observation`, `forecast`, `adviceReadId`, `signalRef`, `decisionUsable`, `observationFidelity`, plus sanitized topic data (`storm`, `workWindowCode`, `frostGate`, `frostQualityRisk`, `heatRisk`).
- **Registration/availability predicate:** as stage 1; no state gating.
- **Handler:** `infoAdviceToolEntries[0].tool.invoke` (`info-advice.ts:274-803`).
- **Engine mutation:** staged `weatherSignalRequests` (`:666-680`) and persisted `adviceReads` (`:723`); `adviceReadId` is a one-way seeded id (`src/farmbench/engine/info-state.ts#adviceReadId`).
- **Scheduler/Night caller:** `advanceAdviceNight` resolves `weatherSignalRequests` into `deliveredSignals` (`market-advice.ts:355-482`), called from `createFinanceSystem` Night (`src/farmbench/engine/finance-system.ts:184-187`).
- **Persisted state and invariants:** delivered signal has distinct `expiresAt` and `signalExpiry`; freshness checked by `adviceSignalFresh` (`market-advice.ts:214-225`).
- **Observation/alert:** `adviceReads`, expiry alerts; `get_weather_forecast` free band vs premium band (`src/farmbench/tools/registry/observe.ts:497-589`).
- **Ledger/NAV settlement:** 2,000¢ once per read; price signals cannot move settlement for weather topics.
- **Exact source symbols:** `weatherAdviceGround`, `publishedForecast`, `adviceObservation`, `adviceQualityMultiplier`, `adjustedRiskRate`, `createOperationWorkOrder`, `frostHarvestGate`, `adviceSaleDecision`, `advanceAdviceNight`.
- **Evidence class:** source-verified; no dispatcher probe.

## Assessment

**Partial.** Advice does change real work decisions for storm (via a supplied `signalRef`) and frost (via a fresh paid read). But the advertised fidelity chain changes only what the agent *sees*, not the frost verdict, and heat/cold never gate anything. See PW-H1, PW-H2, PW-H3.
