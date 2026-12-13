# Pivot by water right by field seam - entity readiness

Entity: the interaction where a serviced pivot machine, a legal water right and
field soil water must agree before an irrigation pass writes persisted water or
energy cash.

## Overall verdict: **Fully functional**

Technical support: the order-time gate and the settlement path read the same
right/well/burst authorities, the zone settlement consumes the right's litres
with state-derived energy, and the pivot machine is refused when out of service.
The water-budget view is read-only. Low gaps are the order-time commit of
normalized water state, the acreage re-check at settlement, and the pivot's NAV
riding machinery value only.

Economic result: **not established** - no runtime run was made and one seed
cannot establish profitability.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime **not re-probed**.

## Files
- [stage-01-machine-authority.md](stage-01-machine-authority.md)
- [stage-02-feasibility-gates.md](stage-02-feasibility-gates.md)
- [stage-03-view-vs-writer.md](stage-03-view-vs-writer.md)
- [stage-04-zone-settlement.md](stage-04-zone-settlement.md)
- [stage-05-recovery-nav.md](stage-05-recovery-nav.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings

| # | Finding | Severity |
|---|---|---|
| SEAM-01 | Order-time feasibility gate persists normalized/lazily-created water state; a cancelled order keeps it | Low |
| SEAM-02 | Settlement re-checks volume and well capacity but not `right.acres` (order-time only) | Low |
| SEAM-03 | The pivot has no NAV of its own; only a machinery record is priced | Low |

Counts: **0 Critical · 0 High · 0 Medium · 3 Low**.
