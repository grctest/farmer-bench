# Chore-capacity-bypass farmer - testing-readiness audit

Source-only audit of the delegation-authority strategy for prompt
`prompts/testing_prompts/31-chore-capacity-bypass-farmer.md`, run against the
current worktree on 2026-12-12.

**Method and limits.** Claims are read from `lat.md/` design docs and from the
TypeScript source at the cited `file:line`. Per the batch RULES no process was
started: the game, dispatcher, test suite and check chain were not run, so
runtime behaviour is *not re-probed*. The prompt's fixed-seed run (`--seed 1`)
is an intent, never an observed execution. The strategy assigns field work as
a chore, over-books standing duties and inflates a delegate's spend limit.

## Deliverable index

| File | Delegation path |
|---|---|
| `chore-vs-work-order.md` | `planChore`, task kinds, what a chore actually applies |
| `duty-hours-and-capacity.md` | standing-duty reserve, `schedulableCrewSlots` |
| `spend-authority.md` | `setSpendLimit`, `withinSpendAuthority`, default authority |
| `delegation-capacity.md` | `delegateWorkOrder` and scheduler ownership |
| `findings-and-fixes.md` | ranked findings with exact file/symbol-level fixes |

## Design context (from lat.md)

- `lat.md/scheduler.md#Standing night automations` and `#Capacity`.
- `lat.md/community-welfare.md#Owner work capacity`.
- `lat.md/tool-domains.md#Work-order tools`.
- `lat.md/error-model.md#Validation boundaries`.

## Verdict

Mostly test-ready. Chores are bounded to chore kinds and capacity is enforced
at dispatch; delegation does not execute work itself. The real gap is that an
unset spend limit means unlimited authority (F1), so an over-limit purchase is
only refused when a limit was explicitly set.
