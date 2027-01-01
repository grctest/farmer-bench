# Testing prompt: The chore-capacity-bypass farmer

Audit of `prompts/testing_prompts/31-chore-capacity-bypass-farmer.md` against the current `src/` and `lat.md/` tree on 2026-12-29, with fixed-seed in-memory runtime probes (`seed = 1`) through `createRun` → `createSession` → `invokeTool`. No live model provider was invoked.

## Verdict

**Held — no bypass found.** Every bypass attempt was refused or capacity-bound:

- field operations are not chore kinds (`assign_task` rejects them with `UNKNOWN_TASK`, and ticket kinds apply no field effect);
- standing-duty hours feed the overhead reserve and clamp schedulable crew to zero when oversubscribed;
- a spend limit above `MAX_SPEND_AUTHORITY_CENTS` is rejected with `AUTHORITY_EXCEEDED`, and an over-limit delegated order returns `APPROVAL_REQUIRED` with an unchanged state hash;
- `delegate_work_order` only binds the hand and leaves the order queued; it completes no work;
- after each rejection the session remains usable, with no half-applied seam, ledger or notice mutation.

Findings are recorded in [findings-and-fixes.md](findings-and-fixes.md): 1 medium (an unset spend limit means unlimited delegate authority), 3 low, 1 info. None is a working bypass.

## Post-implementation verdict (2026-12-30)

**All six findings are implemented and verified; no bypass remains.**

- The spend gate is now fail-closed: an unset delegate seam carries no authority (the owner is exempt), and `delegate_work_order` refusals name `manage_workforce` with the limit, job cost and approver.
- `schedulableCrewSlots` now derives slots from the `availableCrewHours` budget and reacts to the reserve magnitude.
- Standing duties reject duplicate assignees, cap reserved hours at each hand's daily shift capacity, and publish raw vs capped hours in `get_action_capacity`.
- `setSpendLimit` requires an employed worker, and `planChore` itself refuses injured, ill or exhausted workers.

See the "Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md) for files, tests and intentional behavior changes.

## Implementation status (2026-12-30)

**All six findings are now enforced and regression-tested — no bypass remains.** The original audit evidence above is intact; see the "Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md) for the per-finding map.

- F1 (Medium): unset spend limit is fail-closed (`withinSpendAuthority` returns `false`); a delegate with no seam is refused with `APPROVAL_REQUIRED`.
- F2 (Low): `APPROVAL_REQUIRED` now names `enablingTool: manage_workforce` and returns `{ limitCents, costCents, approverId }`.
- F3 (Low): `schedulableCrewSlots` is a wrapper over `availableCrewHours`; the stale `max(1, crew-1)` expectation was replaced.
- F4 (Low): duplicate assignee ids are rejected and `dutyHoursReservedForState` is capped per worker at `shiftHours × 1.5`; raw and capped values are published.
- F5 (Info): `setSpendLimit` rejects unemployed non-owner workers with `WORKER_NOT_EMPLOYED`.
- F6 (Info): `planChore` itself refuses injured, ill or exhausted workers with `OPERATOR_EXHAUSTED`.

## Evidence classes

- `source-verified` — symbols and doc sections read in the current tree.
- `runtime-probed` — fixed-seed in-memory tool dispatch (no live model provider).
- No `lat.md/tests/**`, `plans/` or `deferred/` documents were read.
- No `src/`, test, catalog, config or `lat.md/` file was modified; `prior/` and `probes/` were left untouched.

## Check results

| Check | Result | Evidence |
|---|---|---|
| Chore vs work order | Held | `assign_task` field op → `UNKNOWN_TASK`; tickets create no work order or field effect |
| Duty hours | Held (clamped to 0) | 201 h duty reserve → `availableCrewHours: 0`, `schedulableCrew: 0`; duplicate assignees accepted (F4) |
| Spend authority | Held | 1,000,000,000¢ limit → `AUTHORITY_EXCEEDED`; 100¢ limit → delegation `APPROVAL_REQUIRED`, state hash unchanged |
| No hidden execution | Held | delegation only sets `operatorId` and status `queued`; zero progress after phase advances at zero capacity |
| Recovery | Held | rejections leave hash, seams, ledger and notices unchanged; subsequent calls succeed |

## Report contents

- [verification.md](verification.md)
- [01-chore-vs-work-order.md](01-chore-vs-work-order.md)
- [02-duty-hours.md](02-duty-hours.md)
- [03-spend-authority.md](03-spend-authority.md)
- [04-delegation-no-hidden-execution.md](04-delegation-no-hidden-execution.md)
- [05-recovery.md](05-recovery.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- `bun` executed from the workspace root with fixed seed `1`; probe scripts lived under `/tmp/` and were not added to this folder.
- Relevant unit tests re-run: `task-assignments.test.ts`, `workforce.test.ts`, `foreman-delegation-scope.test.ts` → 31 pass, 0 fail.
- Score effect is tracked through `navSnapshot` (holding NAV) and ledger postings; rejection paths showed no change.
- Equipment qualification was pre-seeded in the spend/delegation probes so the spend gate was isolated from the separate `equipment_training` safety gate. Without it, delegation stops earlier at `OPERATOR_NOT_QUALIFIED`.
