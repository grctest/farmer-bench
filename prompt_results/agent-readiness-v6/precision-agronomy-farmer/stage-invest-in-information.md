# Stage 2 — Invest in information

Tools: `buy_sensor`, `get_sensors`/`list_sensors`, `subscribe`, `get_subscriptions`, `manage_consultation request/status`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `infoEconomyToolEntries` (`tools/registry/info-economy.ts:269`) |
| Reachable | PASS | Cash + owner hours |
| Executed | PASS (source) | `sensorNoiseMultiplier` (`engine/info-sensors.ts:185`), `subscriptionNoiseMultiplier` (`engine/info-subscriptions.ts:158`) |
| Effective | PARTIAL | Noise multipliers feed observation/advice, not a settled profit term (F08-02) |
| Observable | PASS | `publishedSensorNoiseMultiplier` (`info-sensors.ts:101`) |
| Settled/durable | PASS | Dated records with expiry |
| Repeatable/economical | PARTIAL | Value of information unproven |

## Trace
- Tool/schema: sensor/subscription/consultation actions and aliases.
- Registration/availability: `infoEconomyToolEntries`.
- Handler: buy/subscribe/consultation handlers.
- Engine mutation: info records with purchase day.
- Scheduler/Night caller: `observe.ts:3036` folds subscription noise into observation.
- Persisted state/invariants: info network seam.
- Observation/alert: `sensorIrrigationAdvice` uses `publishedSensorNoiseMultiplier` (`sensor-irrigation.ts:187`).
- Ledger/NAV: purchase debit; expiry.
- Evidence class: source-verified.
