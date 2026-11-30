# Stage 1 — Portfolio purchase

**Verdict:** Fully functional. Sensors and subscriptions cost real cash, bind to fields/sources with unique ids, and cannot be bought with caller prices.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Sensor purchase | `src/farmbench/tools/registry/info-economy.ts:260` (`buy_sensor`) | source-verified | pass |
| Subscription purchase | `info-economy.ts:408` (`subscribe`; cash, cap, dir) | source-verified | pass |
| Catalog-derived cost | `info-economy.ts:457-479` (`offer.costCents` from catalog) | source-verified | pass |
| Residual ≤ purchase cost | `src/farmbench/engine/info-sensors.ts#sensorResidualCents:224` | source-verified | pass |

## Complete trace

- **Exposed:** `buy_sensor`/`subscribe` registered once with state-bound schemas.
- **Reachable:** requires cash, owner setup hours and a real field/source; `MAX_SUBSCRIPTIONS` cap applies.
- **Executed:** one expense posts (`payCash`) and one state-bound record with unique id is created.
- **Effective:** assets are active from the purchase date with catalog fidelity/lag; caller price ignored.
- **Observable/recoverable:** `get_sensors`, `get_subscriptions` disclose coverage, lag and expiry; enabling tools named.
- **Settled/durable:** records persist with expiry across ticks/year boundary.
- **Repeatable/economical:** a second season must re-purchase; no free reuse.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `record_marketing_plan` (coherence-only), `submit_forecast`, `publishedSensorNoiseMultiplier`, `settleStripTrialsNight`. Historical stage analysis above is retained.
