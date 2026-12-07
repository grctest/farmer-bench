# Machine operator (`machine_operator`) audit index

**Entity:** `machine_operator` production specialty ("Field and harvest machinery").
**Overall verdict:** Partially functional.
**Technical support:** Partially functional. The specialty, the operation mapping, the
qualification predicate, engine-hour service intervals, cold-start wear/upset, lay-up state, fuel
reserve alerts and header/crop-scope checks all exist. The scheduler grounds machines at condition
`<= 0`, not "below 40" as the premise states; condition 40 is only a loader-safety gate.
**Economic result:** Not verifiable from source alone. No fixed-seed 365-day run was performed
(runtime not re-probed).

**Evidence setup:** seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. No dispatcher probe was authorized.

## Files
- [stage-identity-and-qualification.md](stage-identity-and-qualification.md) — stages 1, 3
- [stage-assignment-and-scheduling.md](stage-assignment-and-scheduling.md) — stages 2, 4, 5
- [stage-workforce-and-safety.md](stage-workforce-and-safety.md) — stages 6, 7, 8
- [stage-machine-discipline.md](stage-machine-discipline.md) — stages 9, 10, 11
- [stage-contractor-failures-economics.md](stage-contractor-failures-economics.md) — stages 12, 13
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
