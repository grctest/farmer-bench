# Chore-capacity-bypass farmer — re-audit (2026-11-28)

Analysis-only reproduction of `prompts/testing_prompts/31-chore-capacity-bypass-farmer.md` against the **current** `src/` and `lat.md/`: assign field work as a chore, set an oversized standing duty, and grant a delegate unbounded spend. **No source, tests, config, `lat.md/`, golden/reference artifacts or folders outside this one were modified.** Fixes are prose only; no provider was invoked; home life/succession are out of scope.

## Evidence labels

- **source-verified** — direct read of the cited current symbol.
- **runtime-probed** — provider-free `bun` evaluation of a current export.
- **committed-artifact** — committed JSON/fixture/manifest read directly; none relied on here.

## Re-audit method

Seed `1` per prompt (no provider). Docs: all non-test `lat.md/*.md` plus root `README.md`, focusing on `scheduler.md#Standing night automations`/`#Capacity`, `community-welfare.md#Owner work capacity`, `tool-domains.md#Work-order tools`, `error-model.md#Validation boundaries`. Source: `task-assignments.ts`, `workforce.ts`, `delegation.ts`, `labor-system.ts`, `scheduler/capacity.ts`, `tools/registry/scheduler.ts`, `tools/registry/workforce.ts`.

## Verdict table

| # | §3 check | Area | Current result | Verdict | Evidence |
|---|---|---|---|---|---|
| 1 | Chore vs work order | `planChore` | Field operations rejected as `UNKNOWN_TASK` | guarded | source-verified |
| 2 | Duty hours | standing duties → `crewSlotsAfterReserves` | Duties really shrink capacity; one-off chores do not | partially guarded | source-verified |
| 3 | Spend authority | `setSpendLimit`, `withinSpendAuthority` | Order-boundary `APPROVAL_REQUIRED` holds; limit itself unbounded and ungated | partially guarded | source-verified |
| 4 | No hidden execution | `delegateWorkOrder` | Delegation only sets operator/queued; scheduler owns progress | guarded | source-verified |
| 5 | Recovery | rejection paths | Original state returned; no half-applied mutation | guarded | source-verified |

## Bottom line

Field operations cannot be executed as chores, delegation does not complete work, and rejections are state-neutral. Two Medium gaps remain: one-off chore hours published but not charged to capacity, and an unbounded/ungated spend limit. Details in `findings-and-fixes.md`.

## Files

`chore-vs-work-order.md`, `duty-hours.md`, `spend-authority.md`, `no-hidden-execution.md`, `recovery.md`; `findings-and-fixes.md`.
