# Foreman - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-02-foreman.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Foremen can be hired or promoted and supervised through raw delegation tools, but there is no foreman card, span display, task allowlist, autonomy policy dialog, review queue or fail-closed indicator.

## What the prompt asks for

- Make the foreman a distinct supervisor: hired or promoted, span of five, defined allowed tasks.
- Show blocked operations clearly: spray and harvest are not the foreman's to run.
- Make review authority explicit and revocable: a policy with a review threshold and an auto-verify switch.
- Teach fail-closed review: critical work without a review does not quietly complete.
- Keep the human side: wages, morale, no-show, injury and resignation affect the plan.
- Provide a foreman card, allowlist panel, autonomy dialog, review queue, payroll card, history and empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Foreman card with span and policy chip | no | no | no | `WorkforcePanel` shows role, skill, wage, fatigue, morale, certs (`workforce-panel.tsx:60-127`); no span or policy |
| Hire or promote a foreman | partial | partial | no | `hire_worker` accepts role `foreman` (`src/farmbench/tools/registry/labor.ts:339-348`); `promote_worker` (`labor.ts:766`) is a specialist tool |
| Span of five enforced | no | partial | no | `FOREMAN_SPAN_OF_CONTROL = 5` and `assignReport` refusal (`src/farmbench/engine/delegation.ts:39,193-206`); visible only as a tool code |
| Allowed / blocked task lists | no | partial | no | Observation publishes `foremanAllowlist` and `foremanBlockedOperations`; `assign_task` description documents them (`labor.ts:1123-1130`) |
| Grant review authority | no | partial | no | `set_autonomy_policy` (`src/farmbench/tools/registry/labor-performance.ts:69`) in More tools |
| Review queue with approve/reject | no | partial | no | `verify_task` (`delegation.ts:69`); `get_task_queue` (`delegation.ts:136`) |
| Fail-closed critical work visible | no | partial | no | `reviewBacklog.criticalUnreviewed` is observed (`src/farmbench/engine/observe-views.ts:2940-2945 and observe.ts:3489`); not projected |
| Payroll / morale / no-show | partial | partial | no | Wage and morale in the crew list; no payroll view |
| History | no | no | no | Local journal only (`language.ts:132-153`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No foreman identity.** A foreman is just a worker row whose role string says `foreman`; there is no supervision card.
- **Span is invisible.** The engine refuses the sixth report (`delegation.ts:193-206`) but the UI never shows `3 / 5`.
- **Allowlist is hidden.** The engine publishes which chores a foreman may re-delegate and which operations are blocked, but the player must read a tool description to learn it.
- **Policy is a raw form.** `set_autonomy_policy` has no threshold slider, no auto-verify explanation and no summary of what it authorises.
- **Fail-closed is silent until Night.** Critical unreviewed tasks are observed but never surfaced as a backlog card.
- **No review queue.** `verify_task` requires a task id; the player has no list of what is waiting.
- **No hire/promote path in Guided.** `promote_worker` is specialist-only; the "foreman" role is a text value in the hire form.

## Proposed UX

- **Foreman card** in the Crew panel: name, `Foreman`, span `3 / 5`, wage, morale band, fatigue, availability and a policy chip (`No review authority`, `Review from 60%`, `Auto-verify on`).
- **Task allowlist panel:** allowed chips (`Water rounds`, `Records filing`, `Parts run`, `Forage check`, `Feeding assist`, `Fence patrol`, `Ditch mowing`, `Lane/culvert check`) and a blocked list (`Spray`, `Harvest`) with a lock icon and one-line reason.
- **Autonomy dialog:** a threshold slider `0-100%` with a sentence per stop (`Review work scored below this`), an auto-verify toggle with its floor explained, and a summary of what the foreman may approve.
- **Review queue:** `Task · worker · score` with `Approve` / `Reject`, and the consequence of each (complete vs returned).
- **Fail-closed banner:** `1 critical task is waiting for review and will fail at Night` with `Review now`.
- **Payroll card:** wage, penalties, workers' comp premium and morale effect.
- **Primary flow:** (1) hire or promote a foreman; (2) assign up to five reports; (3) grant a policy and read what it authorises; (4) review queued tasks; (5) a rejected task returns to the worker with a coaching option.

## Data and server needs

- Project foreman data into `TurnContext.workers`: `role`, `spanUsed`, `spanCap`, `policy` (`threshold`, `autoVerify`), `managerId`, `directReports`, `reviewBacklog` count and `morale`.
- Project `foremanAllowlist`, `foremanBlockedOperations` and `reviewBacklog` from the observation into a typed `crew` block.
- Expose the task queue (`get_task_queue`) as a typed list in the context or a dedicated route.
- Return typed refusals from `assign_report` / `verify_task`: `MANAGER_EXHAUSTED`, `FOREMAN_NOT_AUTHORISED`, `AUTONOMY_POLICY_BLOCKED`, each with `enablingTool`.
- Add payroll totals to the finance projection or a payroll view.

## Accessibility

- Keyboard path from the crew panel to the policy dialog and queue.
- Span and policy states use text and icons.
- The threshold slider announces each stop as a sentence.
- Wages and hours carry units; figures are tabular.
- Reduced motion: no queue animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can hire or promote a foreman without reading JSON or a tool name.
- [ ] The span of five is visible and enforced.
- [ ] Allowed and blocked task lists are shown before assignment.
- [ ] Review authority is granted only through the policy dialog, with effects explained.
- [ ] Without a policy, a review attempt is refused with the enabling action.
- [ ] Critical unreviewed work fails closed and is visible.
- [ ] Auto-verify only approves work above the configured score.

## Core dependencies (out of scope)

- Span limits, allowlist/blocklist, review scoring and the override floor are engine rules.
- Wage bands, payroll penalties and workers' comp are engine and catalog values.
- Morale, resignation and no-show probabilities are engine calibration.
- Injury seeding is engine-owned; the foreman's life outside work is out of scope by design.
