# Foreman — verification record (re-run 2026-11-28)

## Verified directly from current source

- `HEAD = b170effb` (prior audit used `b22a8a34`); foreman-relevant files re-read: `delegation.ts`, `labor.ts`, `labor-system.ts`, `worker-performance.ts`, `crew-morale.ts`, `labour-management.ts`, `task-assignments.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`, `workforce.ts`, and tool registries.
- Symbols confirmed: `FOREMAN_SPAN_OF_CONTROL = 5` (`delegation.ts:36`), `FOREMAN_TASK_ALLOWLIST` (`:428`), `FOREMAN_BLOCKED_OPERATIONS` (`:446`), `foremanCanAssign` (`:441`), `foremanCanAssignOrder` (`:454`), `verifyTask` (`:221`, failed-critical short-circuit `:268-272`, policy check `:296-313`), `delegateWorkOrder` (`:590`), `setAutonomyPolicy` (`worker-performance.ts:191-229`), `createLaborSystem` (`labor-system.ts:719`), private `runNightDomainPasses` (`:678`) and private `rollInjury` (`:184`).
- Tool-layer allowlist at `tools/registry/labor.ts:1164`; scheduler blocklist at `scheduler/index.ts:309`; `ROLE_WAGE_BAND.foreman = 'machinery'` (`labour-management.ts:139-145`).

## Not verified

- No `bun test`, no full check chain, no live model provider, no public-dispatcher invocation, no fixed-seed 365-day run.
- No runtime proof of review enforcement, quit/no-show, payroll posting or year-boundary persistence.
- Prior audit folders are `historical`; they did not establish current status.

## Evidence classification

| Class | Used for |
|---|---|
| `source-verified` | All five open findings and every symbol citation |
| `runtime-probed` | None |
| `committed-artifact` | None relied on for foreman status |
| `historical` | Pre-existing `prompt_results/entity-readiness/**`, excluded from status |

## Verdict reconciliation

Overall **Partially functional**: foreman mechanics are source-verified present (span 5, allowlist/blocklist, autonomy policy, paid wages, injury/quit gates), but failed critical review is owner-only, allowlist attribution is wrong in the prompt, private helpers are miscited, and durability/economics were not runtime-established.
