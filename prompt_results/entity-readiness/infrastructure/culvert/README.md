# Culvert infrastructure asset - entity readiness

Entity: one `culvert` infrastructure asset (due every 120 days) - registration,
inspection, condition decay, Night failure and field blocking, construct
repair, storm/flood damage caps, observation, NAV write-down and the drainage
interaction that makes its failure material.

## Overall verdict: **Fully functional**

Technical support: supported. The culvert is bounded registered state with a
120-day due day, seeded inspection/failure, field blocking, a 0.55 drainage
service floor, capped storm/flood damage, two repair outlets and one NAV formula.
Economic result: **not established** (no runtime run; prevented-loss value is
unmeasured).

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
