# Findings and fixes - milker

All findings are **source-verified** in the current tree.

## MK-01 - `milking` chore binding does not enforce the milker specialty

- **Severity:** Medium
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/task-assignments.ts:453-465`
  (`milking: 'milker'`), `:852-870` (the specialty check only fires when
  `requiredSpecialty === 'stockperson'`), `src/farmbench/tools/registry/labor.ts:1101-1127`
  (`assign_task` accepts any `isTaskKind`, including `milking`).
- **Why it matters:** the collect path and the scheduler correctly require a `milker` at
  `minSkill 0.5` (`registry-livestock.ts:1323-1361`, `scheduler/index.ts:261`, `:330-358`), but the
  generic chore path only enforces the specialty for stockperson. So a worker with no milker
  specialty can be booked on `assign_task kind=milking`; the gate is inconsistent depending on
  which entry point the agent uses.
- **Exact fix:** generalise the check in `planChore` from
  `requiredSpecialty === 'stockperson' && assignedSpecialty !== requiredSpecialty` to
  `requiredSpecialty !== undefined && assignedSpecialty !== requiredSpecialty` (leaving the spray
  certification branch intact), or remove `milking` from the assignable task kinds (see MK-02).
- **Positive regression:** a non-milker is refused `OPERATOR_NOT_QUALIFIED` for `kind=milking`
  with `enablingTool: manage_workforce`, same as the collect path.
- **Negative regression:** a worker holding the `milker` specialty at skill 0.5 is accepted.

## MK-02 - `assign_task kind=milking` is an accepted but non-milking chore kind

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/tools/registry/labor.ts:1097-1127` (description lists no `milking`, yet
  `isTaskKind` accepts it), `src/farmbench/engine/task-assignments.ts:151-156`
  (`TASK_KIND_SPECS.milking`).
- **Why it matters:** the kind exists in `TASK_KIND_SPECS` and passes validation, but the assign
  path only records a chore ticket; it does not touch a herd, the parlor, the bulk tank or milk
  inventory. The real milking loop is `manage_livestock collect`. An agent can believe it milked
  the herd and get no milk.
- **Exact fix:** remove `milking` from the assignable `TaskKind` surface (or return a specific
  `USE_MANAGE_LIVESTOCK` code with `enablingTool: manage_livestock`) and keep the parlour loop on
  the collect path.
- **Positive regression:** `assign_task kind=milking` is refused with a pointer to
  `manage_livestock collect`.
- **Negative regression:** `night_check`/`lambing_watch` remain assignable and still drive night
  cover and exposure.

## MK-03 - Default operator selection refuses owner milking when a non-milker crew exists

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts:1393-1415`.
- **Why it matters:** when `workerId` is omitted and at least one worker is employed but none is a
  qualified milker, collect returns `SPECIALTY_REQUIRED`/`WORKER_UNAVAILABLE` instead of falling
  back to the owner, who is exempt when explicitly named (`:1347-1348`). A farm that hired an
  unrelated field hand is blocked from milking until the agent discovers the explicit
  `workerId: W-owner` workaround.
- **Exact fix:** when no hired milker is ready, fall back to the owner (or include the owner in the
  default candidate order) and report the chosen operator in `data`; keep the specialty refusal
  when the agent explicitly names an unqualified hired worker.
- **Positive regression:** with only a non-milker hired hand, an unnamed-operator collect succeeds as the owner.
- **Negative regression:** explicitly naming the non-milker is still refused with
  `SPECIALTY_REQUIRED`.
