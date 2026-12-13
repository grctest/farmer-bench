# Gate 3 - Progressive and bounded

Decay, overdue debt, flood/escape risk, drift and outage cost worsen under
explicit clamps and integer settlement.

## Bounded curves (source-verified)

- Asset failure risk = min(0.9, (100-condition)/100*0.2 + overdueDays*0.002).
- `infrastructureKindFactor` floors per kind; pump/well/generator floor 0.
- Sensor drift clamped to 1 by `accrueSensorDrift`.
- Outage days capped at `MAX_OUTAGE_DAYS` (30); generator fuel exhaustion notified.
- Automation condition bounded 0-100; load from published profiles.
- Predation risk capped 0.2; events capped 24.
- Drainage stamps FIFO-capped.
- Energy site output bounded by technology profile and meter settlement.

## Verdict

Progressive and bounded; the predation cap is bounded by silently stopping (F2).
