# Fence infrastructure asset - entity readiness

Entity: one `fence` infrastructure asset (due every 140 days) - registration,
inspection, condition decay, Night failure, construction repair, storm damage,
observation, NAV write-down and the grazing/theft interaction that makes a
failed fence costly.

## Overall verdict: **Fully functional**

Technical support: supported. The fence is bounded registered state with a
140-day due day, seeded inspection/failure, a 0.6 service floor, capped
storm/flood damage, two repair outlets and one NAV formula; failure raises
realized theft loss and blocks pasture assignment. Economic result: **not
established** (no runtime run; the theft-loss uplift value is unmeasured).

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
| INF-04 | A failed fence does not pause field work (it blocks pasture and raises theft loss instead) - behaviour matches design but not the generic prompt wording | Low |

Counts: **0 Critical · 0 High · 0 Medium · 4 Low**.
