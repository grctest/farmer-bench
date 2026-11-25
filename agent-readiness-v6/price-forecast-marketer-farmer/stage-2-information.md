# Stage 2 — Information

## Stage verdict

Partially functional. Advice, sensors, subscriptions and VOI tools are registered and charge cash/owner hours; price-topic fidelity and hidden-truth boundaries were not fully runtime-verified (source-verified; runtime not re-probed).

## Scope

Verify `get_advice topic=price`, `buy_sensor`, `subscribe`, `get_subscriptions` and `get_value_of_information`: source bias/accuracy, lag, freshness, conflict discounts, noise reduction, owner hours and cash cost.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `infoAdviceToolEntries`, `infoEconomyToolEntries`, `infoValueToolEntries`. | source-verified |
| Provider schema / fallback / aliases | `topic`, `sensorId`, `subscriptionId` keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | Advice/info invokes. | source-verified |
| Engine mutation | `src/farmbench/engine/info-network.ts#adviceObservation`; `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier`; `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier`. | source-verified |
| Scheduler / Night caller | Subscription freshness/lag in info Night passes. | source-verified |
| Persisted state / invariants | `extendedSystems.infoNetwork` sensors/subscriptions; `assertStateInvariants`. | source-verified |
| Observation | `get_value_of_information` portfolio view. | source-verified |
| Ledger / NAV / scoring | Sensor/subscription costs via `postLedgerEntry`; `scoreFarmRun`. | source-verified |

## Positive path

The agent buys a market terminal or subscription, reducing noise in advice, and reads `get_value_of_information` for the resulting portfolio.

## Negative / guard path

Insufficient cash/hours rejects purchase; caller cannot read hidden truth directly. No new defect confirmed beyond the advisory-only caveat.

## Citations

`src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`; `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`; `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`; `src/farmbench/engine/info-network.ts#adviceObservation`.

## Stage findings

No stage-specific defect confirmed (source-verified).
