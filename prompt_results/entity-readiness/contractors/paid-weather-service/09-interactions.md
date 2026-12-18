# Stage 9 - Interaction with fields, herds, machines and staff

**Gate:** advice touches work-window decisions, sensors and cash, not field/herd biology directly; no hidden machine-capacity dependency beyond the decisions it informs; reading a forecast does not silently mutate weather state; work orders consume the forecast through the documented multiplier path.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| No field/herd biology write in advice handler | `get_advice` returns a state with changed `ledger`, `finance.cashCents` and `extendedSystems.infoNetwork` only (`src/farmbench/tools/registry/info-advice.ts:628-728`); no `cropStand`, herd or field mutation | source-verified |
| Reading a forecast does not mutate weather | `weatherAdviceGround` only calls `dailyWeather`, `forecastWeatherWithConfidence`, `workWindowGate` and `frostHarvestGate` as pure readers (`info-advice.ts:104-153`); engine weather truth is seeded and derived (`lat.md/weather.md:5`, committed-artifact) | source-verified + committed-artifact |
| Work-window gate is the consumption seam | `createOperationWorkOrder` calls `workWindowGateForOrder` with trafficability and operation, and applies the paid storm/frost gates before capacity binding (`src/farmbench/tools/registry-work-orders.ts:1008-1106`) | source-verified |
| Machine capacity is a separate, later gate | Bindings happen in `activateOperationWorkOrder`/scheduler, not in advice (`lat.md/tool-plumbing.md:43-51`, committed-artifact); the advice handler has no machine or crew check | committed-artifact + source-verified |
| Field frost buffer is honoured by the gate | Paid frost gate passes `protectedBufferC: frostBufferC(field)` into `frostHarvestGate` (`registry-work-orders.ts:1087-1091`) | source-verified |
| Multiplier path reaches work orders only indirectly | The chain tightens the observation/band (`info-advice.ts:560-608`); the storm gate consumes the fidelity-scaled `observation.value`, but the frost gate consumes raw `minTempC` (PW-H1) | source-verified |
| `frostHarvestGateForField` is caller-less | The exported field-level authority (`src/farmbench/engine/water-operations.ts:810-842`) has no production caller; live frost gates call `frostHarvestGate` directly (`registry-work-orders.ts:1087`, `registry-work-order-harvest.ts:533`) | source-verified |
| Heating/cold no biology interaction | No heat/cold work-order gate exists (stage 7); indices remain advisory | source-verified |

## Trace

- **Public tool/action and exact schema:** `get_advice` weather topics; work-order tools (`harvest_field`, `spray_field`, `plant_field`) and `manage_work_windows`.
- **Registration/availability predicate:** as stages 1 and 3.
- **Handler:** `get_advice` invoke and `createOperationWorkOrder` gate section.
- **Engine mutation:** advice changes ledger/cash/info state; work orders change scheduler state, not field biology until settlement.
- **Scheduler/Night caller:** `advanceAdviceNight`, `workWindowGateForOrder`, scheduler activation.
- **Persisted state and invariants:** `infoNetwork` seams; work orders carry `frostOverride`/`frostQualityRisk` on completion (`registry-work-order-harvest.ts:566-570`).
- **Observation/alert:** `weatherOutlook`, `forecastOutlook`, work-window alerts (`observe.ts:1047`, `:3072`).
- **Ledger/NAV settlement:** advisory reads never book an agronomic effect; only the 2,000¢ fee posts.
- **Exact source symbols:** `weatherAdviceGround`, `workWindowGateForOrder`, `frostHarvestGate`, `frostBufferC`, `frostHarvestGateForField`, `createOperationWorkOrder`.
- **Evidence class:** source-verified (design-doc statements marked committed-artifact).

## Assessment

**Pass (with caveat).** Advice stays on the information/work-window/cash side and does not silently rewrite weather or biology. The caveat is the caller-less `frostHarvestGateForField` authority (PW-M4) and the fact that the fidelity multiplier does not reach the frost decision (PW-H1).
