# Stock-water-freezing farmer — agentic readiness audit

Narrow environmental lens: hard freezes locking stock water, cutting the drinkable
share and blocking pasture rotation, and how heated troughs and reserve planning
rescue the herd over a full 365-day season.

This run was performed statically against `src/` and `lat.md/` (no live model
provider, no shell execution). Findings are grounded in source symbols, not in a
replayed season.

## Stages

1. [Orientation](01-orientation.md) — freeze forecast, stock-water status, drinkable share.
2. [Freeze fraction](02-freeze-fraction.md) — `waterFreezeFraction` and how the cut is learned.
3. [Water quality and reserves](03-water-quality-and-reserves.md) — `reserveQualityReport`, thirst tiers, mortality.
4. [Heated troughs](04-heated-troughs.md) — `checkStockWater`, `installTroughHeater`.
5. [Rotation](05-rotation.md) — `checkRotation`, `paddockWaterShare`.
6. [Alerts](06-alerts.md) — `waterOpsAlerts`, `thermalReserveForHerd`.
7. [Profit](07-profit.md) — is freeze resilience rewarded/punished over a fixed-seed year?

## Summary

- [Findings and fixes](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes.
- [Verification](verification.md) — what was checked and how.

## Verdict

Partial. Freeze actually cuts intake and drives condition/mortality in the nightly
tick, and the trough heater mutates both the ops seam and herd water quality. But
the agent-facing control loop has dead ends: ice-breaking charges without thawing,
`thaw` cannot clear a stock-water outage, rotation cannot see a forecast freeze,
and no proactive frozen-water alert fires before intake drops.

Original verdict -> enhanced verdict: **Partial -> Partial** (unchanged).

### Enhancement pass

Re-verified against current source: 12 findings confirmed, 0 corrected, 0 invalidated, 1 new (NEW-01, Medium: the trough check drops `clear`/`frozenFraction` from its result and is silent when ice-breaking cannot be paid). No runtime probe; runtime not re-probed.
