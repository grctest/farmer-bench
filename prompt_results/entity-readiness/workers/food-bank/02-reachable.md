# Gate 2 — Reachable

**Verdict: Pass with caveats** (source-verified).

- `availableToolsForState` exposes `donate` in every `M/A/E` phase: no
  `available` predicate, no `prerequisite`, no hidden state. `get_community` is
  always available (`*`).
- Opening state seeds `neighbour-foodbank` from the catalog and pre-seeds
  `reputation['neighbour:neighbour-foodbank']`, so a correct agent can reach the
  outlet with no forged values.
- Authority is explicit: `actingAs` must be `W-owner` or a supervising foreman.
- Prerequisite state for a valid donation (a sound, traceable, unreserved lot)
  must come from real farming; the outlet does not mint lots. Reservation state
  is not surfaced as a donation precondition until FB-M2 is fixed.

See [01-identity-and-reachability.md](01-identity-and-reachability.md),
[02-conditions-and-assignment.md](02-conditions-and-assignment.md),
[05-assignment-and-delegation.md](05-assignment-and-delegation.md).
