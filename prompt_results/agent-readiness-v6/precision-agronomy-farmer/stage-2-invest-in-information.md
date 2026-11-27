# Stage 2 — Invest in information

Verdict: **Partially functional** (purchases are live; economic effect is not wired into settlement).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `buy_sensor`, `get_sensors`, `subscribe`, `get_subscriptions` (`info-economy.ts`), `manage_consultation` (`consultation.ts`), `manage_mail` (`letters.ts`) — one entry each (source-verified) |
| Reachable | Pass | Catalog sensor/offer ids, cash, owner hours; aliases `subscription`/`subscription_id` normalised (source-verified) |
| Executed | Pass | `buy_sensor` posts cost and stores sensor; `subscribe` posts cost and stores subscription (source-verified) |
| Effective | Partial | `sensorNoiseMultiplier` (0.15 floor) and `subscriptionNoiseMultiplier` tighten only read-tool noise (source-verified) |
| Observable/recoverable | Pass | `get_sensors`/`list_sensors` and `get_subscriptions`/`get_value_of_information` expose coverage, expiry and noise (source-verified) |
| Settled/durable | Pass | Sensor residual priced at or below cost (`info-sensors.ts#sensorResidualCents`) so no NAV mint (source-verified) |
| Repeatable/economical | Not verifiable | No settlement consumes observation precision; no seeded run shows a yield/profit delta |

## Trace

`buy_sensor` (`tools/registry/info-economy.ts:259`) computes `costCents = catalog.costCents * quantity`, checks cash and posts a ledger entry; `subscribe` (`:407`) does the same for catalog offers. `sensorNoiseMultiplier` (`engine/info-sensors.ts:161`) multiplies active-sensor `noiseMultiplier` values by kind and field, clamped to `[0.15,1]`; its only consumers are `field-work.ts#scout_field`, `info-advice.ts` and `observe.ts` (read tools). `subscriptionNoiseMultiplier` (`engine/info-subscriptions.ts:151`) is consumed by `observe.ts`, `info-economy.ts` and `subscribedNoiseMultiplierFor` helpers — none in a settlement. `consultation` and `manage_mail` handlers are single registrations with owner-hour costs. Finding **F08-02 (Medium)** is recorded in [findings-and-fixes.md](findings-and-fixes.md). No runtime probe was run.
