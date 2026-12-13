# Lane infrastructure asset - entity readiness

Entity: one `lane` infrastructure asset (due every 150 days) - registration,
inspection, condition decay, Night failure and the field access it gates,
construct repair, weather damage, observation, NAV write-down and the machinery
interaction that makes a failed lane a real blocker.

## Overall verdict: **Fully functional**

Technical support: supported. The lane is bounded registered state with a
150-day due day, seeded inspection/failure, field-work blocking, a 0.75
drainage/access service floor, capped storm/flood damage, two repair outlets and
one NAV formula. Economic result: **not established** (no runtime run; the
prevented machinery-access loss is unmeasured).

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime **not re-probed**.

## Files
- `stage-01-...md` ... `stage-11-...md` - one document per prompt stage
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings

| # | Finding | Severity |
|---|---|---|
| INF-01 | Overdue clock disagrees with the due-day gate after a late inspection | Low |
| INF-02 | Persisted `field.infrastructureServiceFactor` has no reader | Low |
| INF-03 | Pasture assignment is blocked by any failed asset kind | Low |

Counts: **0 Critical · 0 High · 0 Medium · 3 Low**.
