# Farm owner - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-01-farm-owner.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Hired-worker tools and a crew panel exist, and the server observes the owner's hours, fatigue and span, but the owner is absent from the crew UI and there is no day ring, span display, payroll row or ownership explanation.

## What the prompt asks for

- Make the owner a real worker: always on the crew, never hired or fired, never paid a wage, with hours and fatigue that run out.
- Teach the daily budget: a 12-hour cap, fatigue rising with hours, and overtime tracked but unpaid.
- Make supervision first-class: the owner reviews and delegates, with a span of control limiting direct reports.
- Show the owner's certification exemption without leaking it to hired staff.
- Keep the books honest on an owner-only farm: labour is real, but its cash cost is zero.
- Provide an owner card pinned first in the crew panel, a day-budget ring in the top bar, a day planner, a delegation board, a payroll table, an availability list and owner detail tabs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Owner card in the crew panel | no | no | no | `WorkforcePanel` lists only employed hired workers from `context.workers` (`src/_astro/src/components/game/workforce-panel.tsx:44-128`); the owner is not in that projection (`src/_elysia/app/src/sessions/observation.ts:94-111`) |
| Owner hours / 12-hour cap / fatigue | no | partial | no | The observation publishes `owner` with `ownerHoursUsed`, `ownerHoursBudget`, fatigue, stress and sleep debt (`src/farmbench/engine/observe.ts:3491-3500`); `get_owner_status` returns the payload (`src/farmbench/tools/registry/observe.ts:1700`) |
| Span of control | no | partial | no | Owner span is 10 (`src/farmbench/engine/delegation.ts:36`); `get_org_chart` returns reports (`delegation.ts:120`) |
| Assign / delegate work | partial | partial | no | `assign_task` (`src/farmbench/tools/registry/labor.ts:1123`), `delegate_work_order` (`src/farmbench/tools/registry/delegation.ts:276`) as specialist tools |
| Verify delegated tasks | no | partial | no | `verify_task` (`delegation.ts:69`) in More tools / Manual |
| Hire worker | partial | partial | no | `Hire a worker` is a Guided chore (`src/_astro/src/game/action-catalog.ts:289-295`) |
| Set autonomy policy / coach / warn | no | partial | no | `set_autonomy_policy`, `coach_worker`, `warn_worker` (`src/farmbench/tools/registry/labor-performance.ts:23-111`) |
| Payroll table with an owner `0¢` row | no | no | no | No payroll UI in `src/_astro`; owner labour is unpriced (`src/farmbench/engine/labor.ts:465,605-620`) |
| Certification exemption explained | no | no | no | Owner operator path bypasses hired-worker certificates (`src/farmbench/engine/verification.ts:187,246`); never explained in the UI |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The owner is not on screen.** The crew panel starts with hired workers; the owner card the prompt places first does not exist.
- **Hours and fatigue are dropped.** `ownerHoursUsed` / `ownerHoursBudget`, fatigue, span and direct reports are in the observation (`observe.ts:3491-3500`) but not in `TurnContext` (`src/_elysia/app/src/protocol.ts:647-671`) and not rendered.
- **The 12-hour story is missing.** The engine has a sustainable 10-hour budget, an overload band above 12 hours and a catalog daily cap (`src/farmbench/engine/wellbeing-system.ts:12-18`, `src/farmbench/engine/labor.ts:475-478`); the player sees none of it.
- **Span is invisible.** `get_org_chart` is a raw tool; no card shows `4 / 10` or blocks further delegation.
- **No payroll.** Wages appear only as a per-worker `¢/hr` in the crew list; there is no owner `0¢` row or wage expense view.
- **Owner-only farm has no guidance.** With no hires, the crew panel is empty except "No workers employed", which reads as a broken farm rather than a valid mode.
- **Certification exemption is silent.** The player is not told why the owner can spray or drive without a certificate while a hired hand cannot.

## Proposed UX

- **Owner card pinned first in the Crew panel:** avatar, `Owner - unpaid`, a day ring `7 / 12 h` with the number in the centre, a fatigue band (`Rested`, `Tired`, `Overloaded`), `Span 4 / 10`, current task and a list of direct reports.
- **Top-bar day chip:** `Owner 7/12 h` that turns amber at 8 h and red at 12 h, with a tooltip `Overtime is tracked but not paid`.
- **Day planner:** a simple list of the owner's day blocks with `Take`, `Delegate` and `Queue` buttons (no drag required).
- **Delegation board:** tasks grouped by `queued`, `assigned`, `in review`, `done`, with the responsible worker and the owner as reviewer; a `Review` button opens the task.
- **Payroll table:** hired workers with wage, hours and deductions, plus an owner row `0¢ - owner's own labour is unpaid`.
- **Availability list:** workers as `available`, `injured`, `ill`, `on a machine`, `off today`, with `Reassign`.
- **Certification note:** on the owner's detail, `You may operate and spray without a hired-worker certificate; hired hands may not.`
- **Primary flow:** (1) the owner card opens at `0/12 h`; (2) the player takes a chore and sees `+2 h, 2 h left after`; (3) the ring fills; (4) at 10 h a suggestion says `Delegate the evening chores`; (5) the player delegates, reviews the task, and the day ends with an honest `0¢` labour bill.

## Data and server needs

- Project `owner` into `TurnContext`: `hoursUsed`, `hoursBudget`, `hoursCap`, `fatigue`, `stress`, `sleepDebt`, `directReports`, `spanCap`, `currentTaskId` and `available`.
- Include the owner as a pseudo-worker in the crew projection with `role: 'owner'`, `wageCentsPerHour: 0` and `payrollCents: 0`, so the same card component renders it.
- Project the org chart and task queue (or add typed summaries) instead of requiring `get_org_chart` / `get_task_queue`.
- Add a payroll summary (`wagesPayableCents`, per-worker accrued pay, owner `0`) to the context.
- Return typed refusal data from `assign_task` / `delegate_work_order` (`MANAGER_EXHAUSTED`, `FOREMAN_NOT_AUTHORISED`, `OPERATOR_EXHAUSTED`) with the enabling action.

## Accessibility

- Keyboard path from the crew panel to any assignment; the day ring has a numeric `aria-label`.
- Hours, fatigue and span use text and icons, not colour alone.
- Units on hours (`h`), wages (`¢/h`) and money; the span list is a real list with counts.
- Reduced motion: the ring updates without animation.
- Tooltips explain `span of control`, `overtime band` and `unpriced labour`.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can run an owner-only day without reading JSON or a tool name.
- [ ] The owner always appears on the crew and cannot be hired, fired or promoted away.
- [ ] The 12-hour cap and fatigue are visible and enforced.
- [ ] Owner labour appears as unpaid in payroll and mints no wage expense.
- [ ] The certification exemption is explained and does not apply to hired workers.
- [ ] Span of control is visible and blocks further delegation when full.
- [ ] An injured worker's queued task can be reassigned.

## Core dependencies (out of scope)

- Wage bands, fatigue coefficients, span limits and the hour cap are engine rules.
- Qualification and certification logic is engine code; the UI shows the outcome.
- Worker injury and illness are seeded by the engine; the owner's own health is out of scope by design.
- Off-farm income and NAV treatment are engine scoring.
