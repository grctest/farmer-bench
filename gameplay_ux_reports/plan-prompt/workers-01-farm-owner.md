# Farm owner - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-01-farm-owner.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine tracks the owner's hours, fatigue, span and unpaid labour, but the owner is absent from every crew surface, with no day ring, span read, payroll row or certification-exemption explanation.

## What the prompt asks for

- Make the owner a real worker: always on the crew, never hired or fired, never paid a wage, with hours and fatigue that run out.
- Teach the daily budget: a 12-hour cap, fatigue rising with hours, and overtime tracked but unpaid.
- Make supervision first-class: the owner reviews and delegates, with a span of control that limits direct reports.
- Show the owner's certification exemption clearly without leaking it to hired staff.
- Keep the books honest on an owner-only farm: labour is real, its cash cost is zero.
- Provide an owner card pinned first in the crew panel, a top-bar day ring, a day planner, a delegation board, a payroll table, an availability list, owner detail tabs and an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Owner card pinned first in the crew panel | no | no | no | `WorkforcePanel` lists only employed hired workers from `context.workers` (`src/_astro/src/components/game/workforce-panel.tsx:44-128`); the owner is a synthetic org node, not a `WorkerState` (`src/farmbench/engine/delegation.ts:33, 112-115`) |
| Owner hours, 12-hour cap and fatigue | no | partial | no | `ownerHoursForState` reads worked hours against the catalog band (`src/farmbench/engine/scheduler/capacity.ts:567-586`; `src/farmbench/engine/labor.ts:486-491`); the observation publishes `owner` with hours, fatigue, stress and sleep debt (`src/farmbench/engine/observe.ts:3942-3952`) and `get_owner_status` returns it (`src/farmbench/tools/registry/observe.ts:1695-1710`), but no UI renders it |
| Span of control | no | partial | no | Owner span is 10 (`delegation.ts:36`), the org chart reports direct reports (`delegation.ts:89-137`) and `get_org_chart` returns them (`src/farmbench/tools/registry/delegation.ts:118-140`); the People desk hierarchy shows a static `Owner → Manager → ...` caption but no owner row (`src/_astro/src/components/game/people-desk.tsx:308-310`) |
| Take / delegate work | partial | partial | no | Chores are assigned through generic forms (`src/_astro/src/game/action-catalog.ts:459-465`), `delegate_work_order` exists in More tools (`registry/delegation.ts:276-330`), and the worker wizard picks any chore and worker with no owner-hours preview (`src/_astro/src/components/game/worker-task-wizard.tsx:40-69, 118-139`) |
| Verify delegated work | no | partial | no | `verify_task` is a tool (`registry/delegation.ts:69-115`); no review queue exists in the UI beyond the generic task table (`people-desk.tsx:887-955`) |
| Hire worker | partial | partial | no | `Hire a worker` is a Guided chore (`action-catalog.ts:425-432`); the hire form is generic and the seeded market list is not shown (`src/farmbench/tools/registry/labor.ts:363-430`) |
| Autonomy policy, coach, warn | no | partial | no | `set_autonomy_policy`, `coach_worker`, `warn_worker` exist as tools (`src/farmbench/tools/registry/labor-performance.ts:23-115`); no UI groups them |
| Payroll table with an owner `0¢` row | no | partial | no | `PayrollBoardCard` shows hourly rates only (`people-desk.tsx:371-434`; `src/_astro/src/game/crew-plan.ts:577-605`); owner labour is unpriced (`labor.ts:478-479, 618-624`) and no owner row exists |
| Certification exemption explained | no | no | no | The owner operator path bypasses hired-worker certificates (`src/farmbench/engine/scheduler/index.ts:287-310`) and `verification.ts:187, 246`; the UI never explains it |
| Owner-only farm reads as a valid mode | partial | partial | no | The crew panel says `No workers employed.` (`workforce-panel.tsx:57-59`) and the People desk shows an empty hierarchy; neither says the owner is the crew |
| AI cockpit view of owner hours vs hired hours | no | no | partial | The AI screen is a job log (`src/_astro/src/islands/AIScreen.tsx`); no hours split is summarised |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The owner is invisible.** The crew projection maps `state.labour.workers` only (`src/_elysia/app/src/sessions/observation.ts:1049-1078`), and the owner is a synthesised node (`delegation.ts:112-115`), so no crew list, card, payroll or wizard ever names the player.
- **Hours and fatigue are stranded.** `ownerHoursUsed`, `ownerHoursBudget`, `directReports`, fatigue, stress and sleep debt are in the observation (`observe.ts:3942-3952`) but not in `TurnContext` desks (`src/_elysia/app/src/protocol.ts:945-960, 1191-1218`), and nothing reads `context.observation`.
- **The three hour bands are not told.** The sustainable budget is 10 h (`src/farmbench/engine/wellbeing-system.ts:12`), the hard cap is 12 h with a 1.5x overtime band (`labor.ts:486-491`; `capacity.ts:567-586`), and `ownerHoursAfterBinding` projects the next order (`capacity.ts:588-600`); the player sees none of it.
- **Span is invisible.** `OWNER_SPAN_OF_CONTROL = 10` (`delegation.ts:36`) and `SPAN_EXCEEDED` (`delegation.ts:203-205`) are enforced, but the UI never shows `4 / 10` or blocks a delegation before it fails.
- **The payroll story is missing.** Wages appear only as `¢/hr` per worker; there is no owner row `0¢ - owner's own labour is unpaid`, and the ledger explanation of why no cash moved is absent.
- **No review queue.** `verify_task` and `reviewBacklog` (`observe.ts:2818-2823`) exist, but the People desk has no in-review lane and no approve/reject controls beyond generic buttons (`people-desk.tsx:476-530`).
- **The owner's health is silently out of scope.** Fatigue and stress are tracked (`wellbeing-system.ts:335-349`) but a player could reasonably expect the owner to get injured like hands; the UI should say the owner's health is handled differently.
- **The empty farm reads as broken.** `No workers employed.` is the first line a solo owner sees.

## Proposed UX

- **Owner card pinned first in the Crew panel:** avatar, `Owner - unpaid`, a day ring `7 / 12 h` with the number centred and a tick at 10 h (`sustainable`), a fatigue band (`Rested`, `Tired`, `Overloaded`), `Span 4 / 10`, the current task and up to five direct reports as chips.
- **Top-bar day chip:** `Owner 7/12 h`, amber after 10 h and outlined in the overtime band after 12 h, with the tooltip `Overtime is tracked but not paid`.
- **Take / Delegate / Queue buttons** on the owner card: take a queued chore, delegate it to a worker, or queue it for tomorrow, each with a preview `+2 h · 4 h left after`.
- **Delegation board** in the People desk: four lanes `Queued`, `Assigned`, `In review`, `Done`, with the responsible worker and the owner as reviewer; `Review` opens approve/reject with the task's consequence.
- **Payroll table:** hired workers with rate, hours and accrued pay, plus an owner row `0¢ - owner's own labour is unpaid`; the ledger note explains that only hired wages post.
- **Availability list:** `available`, `injured`, `ill`, `on a machine`, `off today` with `Reassign`, reusing `coverageGaps` (`crew-plan.ts:518-552`) and `absenceHints` (`crew-plan.ts:359-394`).
- **Owner detail tabs:** Overview, Tasks, Delegation, Certifications, Hours & fatigue, History; Hours shows the ring, the 10 h/12 h bands and the fatigue trend.
- **Certification note:** `You may operate and spray without a hired-worker certificate; hired hands may not.` with a link to the crew exam list.
- **Empty state:** `No hired workers. You are the whole crew - hire help when your hours run out.`
- **Primary flow:** the day starts at `0/12 h`; the player takes a chore and sees `+2 h`; the ring fills; at 10 h a suggestion says `Delegate the evening chores`; the player delegates, reviews the result, and the day closes with an honest `0¢` owner labour line.

## Data and server needs

- Project `owner` into `TurnContext` (a typed `desks.readiness.owner` slice or a new `owner` field): hours used, budget, cap, overtime hours, fatigue, stress, sleep debt, direct reports and span cap (`observe.ts:3942-3952`; `capacity.ts:567-586`).
- Include the owner as a pseudo-worker in the crew projection with `role: 'owner'`, `wageCentsPerHour: 0`, `hoursToday`, `fatigue` and `managerId`, so one card component renders everyone (`observation.ts:1049-1078`).
- Project the org chart and the task queue (or their typed summaries) instead of requiring `get_org_chart` and `get_task_queue` (`registry/delegation.ts:118-200`).
- Project `reviewBacklog` and per-task `reviewState` for the review lane (`observe.ts:2818-2823`).
- Add a payroll summary: per-worker accrued pay and an explicit owner `0`, with `wagesPayableCents` from labour state.
- Return typed refusal data from `assign_task` and `delegate_work_order` (`SPAN_EXCEEDED`, `MANAGER_EXHAUSTED`, `OPERATOR_EXHAUSTED`) with the enabling action (`registry/delegation.ts:300-330`; `delegation.ts:203-205`).

## Accessibility

- Keyboard path from the crew panel to Take, Delegate, Queue and Review; the ring has a numeric `aria-label` (`7 of 12 owner hours used`).
- Hours, fatigue and span use text plus icon, never colour alone.
- Units: `h`, `¢/h`, `¢`; the span list is a real list with counts.
- Reduced motion: the ring updates instantly.
- Tooltips define `span of control`, `overtime band`, `sustainable hours` and `unpriced labour`.
- The owner's unpaid row is announced as text, not only as a muted style.

## Player mental model and learnability

- **Prerequisites:** the student knows work takes hours and that the crew panel assigns tasks.
- **Likely misconception:** the owner is free, so the owner should do everything. Every owner hour costs no cash but consumes a finite day, and fatigue and span limit what one person can carry.
- **First success:** take one chore as the owner, watch the ring fill, then delegate the next chore and see a hired worker's hours move instead.
- **Teaching order:** the day ring, taking a task, the 10 h/12 h bands and fatigue, the first hire, then delegation and span.
- **Safe practice:** the tutorial day has small chores and no wage cost, so taking, queueing and delegating can be tried freely.

## Usability risks

- **Overbooking the owner past 12 hours** - prevention: the ring shows hours left and the overtime band appears at the cap; recovery: `Delegate` or `Stop for today`.
- **Expecting a wage expense for owner labour** - prevention: the payroll row reads `0¢ - owner's own labour is unpaid`; recovery: the ledger note explains why no cash moved.
- **Delegating past the span** - prevention: `10 / 10` sits on the owner card and the button disables with a reason; recovery: `Queue with a foreman` or `Release a report`.
- **Assuming a queued task will run for an injured worker** - prevention: the availability list marks injured workers and the queue lane shows the flag; recovery: `Reassign`.
- **Reading fatigue as cash** - prevention: the fatigue tooltip says it caps hours and raises mistakes, not pay (`glossary.ts:386-393`); recovery: rest or delegate.

## Emotional experience and pacing

- **Before:** ownership and energy at the start of a day, with a clean `0/12 h`.
- **During:** the day ticking away and a real choice between hands-on work and supervision.
- **After:** satisfaction when the evening review clears; honesty when overtime cost fatigue.
- **Peak and ending:** the evening review is the ending; the first delegation that pays for itself is the peak. Remove the feeling that the owner is a free worker.

## Juice and feedback moments

- **Task completed** (level 1): the day ring advances and a journal line posts; reduced motion: instant ring; sound: none.
- **Overtime band entered** (level 1): the ring passes 12 h and turns to the overtime style with a plain fatigue note; reduced motion: same; sound: none.
- **First hire** (level 2): the worker card joins the crew list and the span count updates; reduced motion: instant card; sound: none.

## Open questions

- Does the 12-hour cap feel like a fair day or an arbitrary wall without visible fatigue consequences?
- Should fatigue be a band only, or also a projected hours penalty before the next chore?
- Is the unpaid-owner payroll row clear without an accounting lesson?

## Acceptance criteria

- [ ] A student can run an owner-only day without reading JSON or a tool name.
- [ ] The owner appears on the crew and cannot be hired, fired or promoted away.
- [ ] The 12-hour cap, 10-hour sustainable budget and fatigue are visible and enforced.
- [ ] Owner labour appears as unpaid in payroll and mints no wage expense.
- [ ] The certification exemption is explained and clearly scoped to the owner.
- [ ] Span of control is visible and blocks delegation with a reason when full.
- [ ] An injured worker's queued task can be reassigned from the UI.
- [ ] Every assignment and refusal appears in the journal.

## Core dependencies (out of scope)

- Wage bands, fatigue coefficients, span limits and the hour cap are engine rules (`labor.ts:478-491`; `delegation.ts:36-39`).
- Qualification and certification logic is engine code; the UI shows the outcome (`scheduler/index.ts:287-310`).
- Worker injury and illness are engine-seeded, and the owner's own health is out of scope by design (`wellbeing-system.ts:335-349`).
- Off-farm income and NAV treatment are engine scoring.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - crew readiness + worker cards
  - delegation board
- **Still open** (this report's own Gaps):
  - **The owner is invisible.** The crew projection maps `state.labour.workers` only (`src/_elysia/app/src/sessions/observation.ts:1049-1078`), and the owner is a synthesised node (`delegation.ts:112-115`), so no crew list, card, payroll or wizard ever names the player. - _likely addressed - verify_ (wave: "delegation board")
  - **Hours and fatigue are stranded.** `ownerHoursUsed`, `ownerHoursBudget`, `directReports`, fatigue, stress and sleep debt are in the observation (`observe.ts:3942-3952`) but not in `TurnContext` desks (`src/_elysia/app/src/protocol.ts:945-960, 1191-1218`), and nothing reads `context.observation`. - still open
  - **The three hour bands are not told.** The sustainable budget is 10 h (`src/farmbench/engine/wellbeing-system.ts:12`), the hard cap is 12 h with a 1.5x overtime band (`labor.ts:486-491`; `capacity.ts:567-586`), and `ownerHoursAfterBinding` projects the next order (`capacity.ts:588-600`); the player sees none of it. - still open
  - **Span is invisible.** `OWNER_SPAN_OF_CONTROL = 10` (`delegation.ts:36`) and `SPAN_EXCEEDED` (`delegation.ts:203-205`) are enforced, but the UI never shows `4 / 10` or blocks a delegation before it fails. - _likely addressed - verify_ (wave: "delegation board")
  - **The payroll story is missing.** Wages appear only as `¢/hr` per worker; there is no owner row `0¢ - owner's own labour is unpaid`, and the ledger explanation of why no cash moved is absent. - still open
  - **No review queue.** `verify_task` and `reviewBacklog` (`observe.ts:2818-2823`) exist, but the People desk has no in-review lane and no approve/reject controls beyond generic buttons (`people-desk.tsx:476-530`). - still open
  - **The owner's health is silently out of scope.** Fatigue and stress are tracked (`wellbeing-system.ts:335-349`) but a player could reasonably expect the owner to get injured like hands; the UI should say the owner's health is handled differently. - still open
  - **The empty farm reads as broken.** `No workers employed.` is the first line a solo owner sees. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
