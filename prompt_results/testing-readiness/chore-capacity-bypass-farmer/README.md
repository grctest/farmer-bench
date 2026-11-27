# Chore-capacity-bypass farmer — analysis-only audit

## Scope

Analysis-only reproduction of `prompts/testing_prompts/31-chore-capacity-bypass-farmer.md` from the delegation-boundary persona: assign field work as a chore, over-book standing duty hours, and raise a delegate's spend limit before a purchase order. **No source, tests, config, `lat.md/`, golden files or other audit folders were modified.** All fixes are prose only; no model provider was used. Home life/succession are out of scope.

## Seed and method

- Prompt seed `1`. Deterministic **pure-helper runtime probes** were run against current source with synthetic states via `node --experimental-strip-types` (no model provider, no dispatcher session); all other claims are **source-verified**. Full seed-1 session probes were not completed because of concurrent-edit I/O errors and a missing `node_modules/@noble/hashes/_md.js`.
- Docs: all non-test `lat.md/*.md` plus root `README.md`; focus on `lat.md/scheduler.md#Standing night automations`/`#Capacity`, `lat.md/community-welfare.md#Owner work capacity`, `lat.md/tool-domains.md#Work-order tools`, `lat.md/error-model.md#Validation boundaries`, `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`.
- Source: `task-assignments.ts`, `workforce.ts`, `delegation.ts`, `scheduler/capacity.ts`, `labor-system.ts`, `tools/registry/scheduler.ts`, `tools/registry/workforce.ts`.

## Verdict table

| # | Check | Area | Result | Verdict |
|---|---|---|---|---|
| 1 | Chore vs work order | `planChore` | Bounded to chore-kind `TASK_KIND_SPECS`; field ops return `UNKNOWN_TASK` | guarded |
| 2 | Duty hours | `dutyHoursReservedForState`, capacity | Standing duty hours raise the overhead reserve; one-off chore hours are persisted/reported but not deducted from schedulable hours | **partially guarded** |
| 3 | Spend authority | `setSpendLimit`, `withinSpendAuthority` | Over-limit → `APPROVAL_REQUIRED`; tool has no upper bound or authority check, and absence of a limit means unlimited | guarded with design gap |
| 4 | No hidden execution | `delegateWorkOrder` | Reassigns/queues only; scheduler still owns progress | guarded |
| 5 | Recovery | rejection paths | Handlers return unchanged state on rejection; no half-applied mutation | guarded |

## Runtime probe evidence (provider-free, synthetic state)

- `withinSpendAuthority` with limit 100c: 200c cost → `false`; 50c cost → `true`; with no seam → `true` (unlimited default).
- `setSpendLimit(..., 1e12)` succeeded (`{id:'W1', costCents:0}`) with no upper bound.

## Files in this folder

- `chore-vs-work-order.md`, `duty-hours.md`, `spend-authority.md`, `no-hidden-execution.md`, `recovery.md` — one document per §3 check.
- `findings-and-fixes.md` — severity-ranked findings and prose-only fixes.
