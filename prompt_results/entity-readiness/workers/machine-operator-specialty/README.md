# Machine operator (`machine_operator`) audit index

**Entity:** `machine_operator` production specialty ("Field and harvest machinery").
**Overall verdict:** Partially functional -> Partially functional (enhancement pass: verdict retained; basis corrected).
**Technical support:** Partially functional. The specialty, the operation mapping, the
qualification predicate, engine-hour service intervals, cold-start wear/upset, lay-up state, fuel
reserve gates, header/crop-scope checks and combine-setting loss all exist and are consumed.
Correction: the scheduler grounds machines below condition 40 via `machineGrounded`
(`GROUNDED_CONDITION = 40`), and overdue service is a hard `DUE_SERVICE` binding gate; the two
original Medium/Low findings claiming otherwise are invalidated. One Medium defect remains: the
generic `assign_task` path enforces the specialty only for `stockperson` (NEW-01).
**Economic result:** Not verifiable from source alone. No fixed-seed 365-day run was performed
(runtime not re-probed).
**Enhancement pass:** 3 original findings re-checked: 1 confirmed, 0 corrected, 2 invalidated
(MO-01, MO-03), 1 new (NEW-01, Medium). See
[findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).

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
