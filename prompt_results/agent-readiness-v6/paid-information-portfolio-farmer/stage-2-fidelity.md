# Stage 2 — Fidelity

**Verdict:** Fully functional. Each purchased asset tightens only the band it covers, applies only while active, and never discloses hidden truth.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Sensor noise multiplier | `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier:161` (active, kind, field filter) | source-verified | pass |
| Subscription noise multiplier | `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier:151` | source-verified | pass |
| Advice quality | `src/farmbench/engine/info-network.ts#adviceQualityMultiplier:398` | source-verified | pass |
| Covered-source lag/waiver | `info-subscriptions.ts#advisedLagDays:183`, `#advisedVisitCostCents:165` | source-verified | pass |

## Complete trace

- **Exposed:** fidelity shown as banded observation noise, never raw hidden state.
- **Reachable:** only active, unexpired, kind/field/source-matching assets contribute.
- **Executed:** multipliers are combined and clamped to `[0.15, 1]`; uncovered sources get no fidelity.
- **Effective:** the agent's view tightens only for the covered variable; hidden truth unchanged.
- **Observable/recoverable:** `get_sensors`, `get_subscriptions`, `get_advice` disclose coverage/freshness.
- **Settled/durable:** asset state persists with expiry; staleness fails closed.
- **Repeatable/economical:** re-purchase needed each season.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `record_marketing_plan` (coherence-only), `submit_forecast`, `publishedSensorNoiseMultiplier`, `settleStripTrialsNight`. Historical stage analysis above is retained.
