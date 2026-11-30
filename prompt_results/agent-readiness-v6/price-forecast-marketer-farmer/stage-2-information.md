# Stage 2 — Information (price-forecast marketer farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`get_advice topic=price`, `buy_sensor`, `subscribe`, `get_subscriptions`, `get_value_of_information`: source bias/accuracy, lag, freshness, conflict discounts, noise reduction, owner hours, cash cost.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `infoAdviceToolEntries:232`; sensor/subscription/value tool entries registered once. | source-verified |
| Reachable | Cash/hour gates enforced in purchase handlers. | source-verified |
| Executed | `adviceObservation:337` consumes `info-network.ts` fidelity; dispatch at `:514`. | source-verified |
| Effective | `sensorNoiseMultiplier:161`, `subscriptionNoiseMultiplier:151` reduce noise; hidden draws not leaked. | source-verified |
| Observable/recoverable | Status reads disclose subscriptions, hours and enabling tools. | source-verified |
| Settled/durable | Purchase/subscription markers persist; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Renewal costs post once per period; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `get_advice(topic=price, ...)`, `buy_sensor`, `subscribe`, `get_subscriptions`, `get_value_of_information`.
- **Registration/availability:** `info-advice.ts:232`, info-economy/info-value entries; `TOOL_REGISTRY:579`.
- **Handler:** info tool handlers.
- **Engine mutation:** `info-network.ts#adviceObservation:337`; `info-sensors.ts#sensorNoiseMultiplier:161`; `info-subscriptions.ts#subscriptionNoiseMultiplier:151`.
- **Scheduler/Night caller:** advice/subscription freshness advanced by Night info systems.
- **Persisted state/invariants:** sensors/subscriptions; `assertStateInvariants:115`.
- **Observation/alert:** `buildObservation:2702`.
- **Ledger/NAV:** purchase/subscription costs via `postLedgerEntry:141`.
- **Exact symbols:** `src/farmbench/tools/registry/info-advice.ts:232,514`; `src/farmbench/engine/info-network.ts:337`; `src/farmbench/engine/info-sensors.ts:161`; `src/farmbench/engine/info-subscriptions.ts:151`; `src/farmbench/tools/registry/info-value.ts:41`.

## Positive path
Buy a market terminal subscription; assert advice noise decreases and cost posts once.

## Negative / guard path
Buy without cash/hours; assert rejection and no state mutation. Historical caveat: advice price effects flow through `market-advice.ts:68`, not forecast accuracy.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`, `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor`, `src/farmbench/engine/info-subscriptions.ts#pruneExpiredSubscriptions`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`. Historical stage analysis above is retained; no runtime probe was run.
