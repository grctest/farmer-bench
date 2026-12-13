# Ditch infrastructure asset - entity readiness

Entity: one `ditch` infrastructure asset (due every 90 days) - registration,
inspection, condition decay, Night failure and field blocking, construct-based
repair, storm/flood damage, observation, NAV write-down and the drainage
interaction that makes its failure costly.

## Overall verdict: **Fully functional**

Technical support: supported. The asset is bounded, registered with a unique id
and a fixed 90-day due day, inspected on a seeded risk, fails at Night with
notices, blocks field work, derates drainage service (0.45 floor), takes storm
and flood damage, repairs through cash or a construct order, and is priced once
in NAV. Economic result: **not established** - the prevented loss (drainage,
field access) is real but unmeasured, and no runtime run was made.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime **not re-probed**.

## Files
- `stage-01-...md` through `stage-11-...md` - one document per prompt stage
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings

| # | Finding | Severity |
|---|---|---|
| INF-01 | Overdue-day clock disagrees with the day-of-year due gate after a late inspection | Low |
| INF-02 | Persisted `field.infrastructureServiceFactor` has no reader | Low |
| INF-03 | Pasture assignment is blocked by any failed asset kind, not just access kinds | Low |

Counts: **0 Critical · 0 High · 0 Medium · 3 Low**.
