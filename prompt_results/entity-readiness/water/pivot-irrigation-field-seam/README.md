# Pivot by water-right by field seam (two-entity interaction) - entity readiness

Entity: the seam where a serviced pivot, a legal water right and field soil water must
agree before an irrigation pass writes persisted water or energy cash.

## Overall verdict: **Partially functional**

The settlement seam itself is strong: `applyIrrigateCompletion` is the sole writer of
field water, consumes right litres, prices energy from state, and applies zone
settlement once - all source-verified. The partial verdict comes from a pivot-service
inconsistency across two public outlets (one free and stronger, one paid and weaker).

- **Technical support:** supported. Feasibility gates precede writes; the view is
  read-only; zone settlement is bounded and persisted; a burst/failed pass is visible
  and durable.
- **Economic result:** not established, and one economic exploit was found in the pivot
  service outlets (`P7-1`, High). No season run was performed.

## Files
- [stage-01-02-machine-feasibility.md](stage-01-02-machine-feasibility.md)
- [stage-03-04-view-zone-settlement.md](stage-03-04-view-zone-settlement.md)
- [stage-05-recovery-nav.md](stage-05-recovery-nav.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime **not re-probed**.

## Enhancement pass

- Verdict: `Partially functional -> Partially functional` (unchanged).
- Counts: 3 confirmed / 0 corrected / 0 invalidated / 1 new (NEW-01, Medium: `servicePivot` has no pivot-existence precondition and can charge 6,000¢ to create a phantom pivot-uniformity state).
- P7-1, P7-2 and P7-3 all reproduce in current source; the P7-1 fix must be coordinated with the free `inspect_pivot` service branch. Details in [verification.md](verification.md).
