# Worker illness and reassignment audit

Audit of the seeded temporary worker illness path: onset, availability, reassignment, recovery, observation and invariants.

## Overall verdict

**Partially functional.** Onset, availability, reassignment and observation are implemented and source-verified; recovery has one Low ordering edge case where recovery and a new onset can occur in the same Night (WI-1). Runtime **not re-probed**.

## Technical vs economic result

- Technical: the illness seam is deterministic, bounded and persisted; an ill hand is excluded from assignment and an active order is paused.
- Economic: an ill hand earns no work hours; reassignment does not lose or duplicate the order. Wage effects were traced only at the availability boundary.

## Fixed evidence setup

Seed 42, `realism_v1`, "standard diversified farm", 365 days. Runtime not re-probed.

## Stage index

| Stage | File | Verdict |
| --- | --- | --- |
| Illness onset | [stage-1-illness-onset.md](stage-1-illness-onset.md) | Fully functional |
| Availability | [stage-2-availability.md](stage-2-availability.md) | Fully functional |
| Reassignment | [stage-3-reassignment.md](stage-3-reassignment.md) | Fully functional |
| Recovery | [stage-4-recovery.md](stage-4-recovery.md) | Partially functional (WI-1) |
| Observation and invariants | [stage-5-observation-invariants.md](stage-5-observation-invariants.md) | Fully functional |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
