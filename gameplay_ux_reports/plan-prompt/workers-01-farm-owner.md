# Farm owner - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-01-farm-owner.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The owner is already a real, pinned, unpaid worker: the Crew panel shows "Owner (you)", hours used/shift, span used/limit and "0¢/hr, unpaid" (`src/_astro/src/components/game/workforce-panel.tsx:70-83`), and the People desk has an "Owner's day" card with a day ring, used/limit hours, a sustainable budget and a hard limit plus a text equivalent (`src/_astro/src/components/game/people-desk.tsx:707-794`). `dayRing` and `fatigueBand` are honest projections (`src/_astro/src/game/crew-plan.ts:901-952`), and `taskWageEstimate` explicitly warns "owner overtime is tracked but not paid" (`src/_astro/src/game/worker-plan.ts:101-103`). The gap is in *doing*: `Delegate`/`Hire`/`Assign` open generic schema forms, the worker picker shows raw ids, there is no hours-before → after + fatigue-before → after confirm block, and the 12-hour cap is a projected hard limit rather than a visible "cap reached — delegate or stop" state with a named next action. The owner is visible and honestly costed; the daily budget is not yet a decision.

## What the prompt asks for

- Make the owner a real worker: always on the crew, never hired/fired, never paid a wage, with hours and fatigue that run out.
- Teach the daily budget: 12-hour cap, fatigue rising with hours, overtime tracked but unpaid.
- Make supervision first-class: reviews and delegation with a span of control limiting direct reports.
- Show the certification exemption clearly without leaking it to hired staff.
- Keep books honest on an owner-only farm: labour is real, cash cost is zero.
- Guided Farm owner card pinned first, day-budget ring, suggestion cards, journal/inbox; Manual Crew/Owner detail and Labour tools; AI Crew job view.
- Assignment and hire controls: availability-grouped picker with reasons on disabled rows, wage ¢/h band, shift stepper default 8, hours preview bounded by 12.
- Owner card with ring `7/12 h`, fatigue band, span `4/10`, direct reports; delegation board; payroll row reading `0¢ — owner's own labour is unpaid`.
- Deal line on confirm (hours, fatigue before → after, who else could take it) and in-dialog receipt.
- Accessibility: ring numeric label, text + icons, units, real span list, reduced motion, tooltips, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = end to end; **partial** = a projection or form exists but the decision-critical piece is missing; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Owner pinned first in crew, unpaid | yes | yes | no | Owner line first with "0¢/hr, unpaid" (`workforce-panel.tsx:70-83`); "Owner · unpaid" badge (`people-desk.tsx:313-315`) |
| Day ring `7/12 h` with numeric label | partial | yes | no | `DayRingGauge` + text equivalent (`people-desk.tsx:721,770-776`); `dayRing` projection (`crew-plan.ts:910-952`) |
| Fatigue band + overtime tracked unpaid | partial | yes | no | Fatigue badge + "Overtime N h · unpaid for the owner" (`people-desk.tsx:340-353`); warning at `worker-plan.ts:101-103` |
| 12-hour cap enforced with next action | no | partial | no | Hard-limit badge (`people-desk.tsx:741-745`) but no "cap reached — delegate/stop" state |
| Span of control visible and enforced | partial | yes | no | "Span N / M" (`workforce-panel.tsx:80-81`; `people-desk.tsx:354-358`); no block on 11th report in UI |
| Certification exemption explained | no | partial | no | No exemption copy; generic certifications list (`people-desk.tsx:451-462`) |
| Owner-only payroll row `0¢` | yes | yes | partial | "0¢/hr · owner's own labour is unpaid" (`people-desk.tsx:331-332`); payroll board marks owner (`crew-plan.ts:669-743`) |
| Availability-grouped worker picker with reasons | partial | partial | no | `workerOptions` groups Available/Tired and disables others with detail (`entity-options.ts:122-139`); ids in labels (`:154`) |
| Hours preview bounded by 12, before → after | no | partial | no | Hours stepper min 1 max 12 (`worker-task-wizard.tsx:240-255`); no before → after preview |
| Wage band with default mid-band | no | partial | no | `hire_worker.skill` bounded (`action-fields.ts:650-656`); wage `min: 0` with no band shown |
| Delegate / verify / hire with in-dialog receipt | no | partial | no | Confirm opens generic task form (`worker-task-wizard.tsx:73-85`); shared receipt stage exists (`game-flows.tsx:216,295`) |
| Refusal appears in journal with next action | no | partial | no | Disabled buttons carry `title={reason}` (`workforce-panel.tsx:167`) but no journal line |
| AI Crew view of owner hours vs hired hours | no | no | no | No owner-specific cockpit view |

## Gaps

- **The cap is a badge, not a decision.** `OwnerDayCard` shows a "sustainable / hard limit" badge (`people-desk.tsx:741-745`) but nothing says "You are at 12 of 12 hours — delegate the evening chores or stop for today." No suggestion is emitted for the cap or low hours.
- **No hours + fatigue before → after confirm.** The task wizard's preview is a `SettlementTicket` with base wage only (`worker-task-wizard.tsx:107-120`); it does not show hours left after, fatigue before → after, or who else could take the task.
- **The picker is generic and id-heavy.** `worker-task-wizard.tsx:185` renders `entry.id` in mono beside the name; `workerOptions` appends `(${id})` to labels in schema forms (`entity-options.ts:154`). The prompt wants availability grouping with reasons — `workerOptions` does group and disable with detail (`entity-options.ts:122-139`), but the detail is not prominent in the wizard.
- **Span is shown but not enforced visibly.** `workerReadiness.spanUsed/spanLimit` (`crew-plan.ts:1037-1038`) and the badge (`people-desk.tsx:354-358`) are displayed; there is no "Queue with a foreman" / "Release a report" recovery on an 11th report.
- **Certification exemption is absent.** The owner's spray/drive exemption is mentioned in neither `workforce-panel.tsx` nor `people-desk.tsx` beyond generic cert badges.
- **No receipt stage for assignment/delegation/verification.** `confirm()` closes the wizard and opens the generic form (`worker-task-wizard.tsx:73-85`); the shared receipt (`game-flows.tsx:295,316`) is unused here.
- **Wage has no visible band.** `hire_worker.hourlyWageCents` only has `min: 0` (`action-fields.ts:664`); no posted band or suggested valid value on refusal.
- **No AI owner-hours view.** Decision trace groups tool calls (`decision-trace-panel.tsx:230-232`) but has no owner-vs-hired hour comparison.

## Proposed UX

- **Owner card pinned first** in the Crew panel with a ring `7 / 12 h`, fatigue band, span `4 / 10`, direct-report list and "unpaid" text — already largely present (`workforce-panel.tsx:70-83`, `people-desk.tsx:313-358`); add the day's queued owner orders as human task names, not mono ids (`people-desk.tsx:779-789`).
- **Day planner** with drag-free `Take`, `Delegate`, `Queue` buttons, reusing `WorkerTaskWizard`'s chore step (`worker-task-wizard.tsx:143-163`) but replacing the id list with human labels.
- **Assign/delegate confirm block:** hours this task, hours left after (bounded by 12), fatigue before → after labelled `estimate`, who else could take it, and "No cash moves — your hours are unpaid." End on the shared receipt stage (`game-flows.tsx:216,295`) with `Do another`/`Done`, mirrored in the journal.
- **Cap and span states:** at 12 hours the ring enters an overtime band with "Overtime tracked, unpaid — Delegate or Stop for today"; at `10/10` the `Delegate` button reads "Span full (10 of 10) — Queue with a foreman / Release a report" on its face. Both are visibly disabled with a reason, never a silent no-op.
- **Certification note** on the owner card only: "You may drive and spray without hired-worker certificates; this exemption does not apply to hired staff." Keep it off hired cards.
- **Payroll table:** owner row `0¢ — owner's own labour is unpaid` (`people-desk.tsx:331-332`), never a blank cell read as zero cost; the ledger explanation appears on hover and in the receipt.
- **Per mode:** Guided Farm gets a suggestion at 10/12 hours ("delegate the evening chores") via `SuggestionsPanel` (`suggestions-panel.tsx:29-49`); Manual keeps the full Labour tools and owner detail; the AI cockpit shows owner hours vs hired hours with tool labels from `humanizeTool` (`decision-trace-panel.tsx:48-50`), no juice.

## Data and server needs

- Publish `ownerCapHours`, `fatigueBefore`, `fatigueAfterEstimate`, `hoursLeftAfter` and `alternativeWorkerIds` for the assignment preview; the current `owner` flag and ring (`crew-plan.ts:983,910-952`) are a good base.
- Publish `certificationExemptionOwnerOnly` on the owner row; do not send it on hired rows.
- Publish `spanLimit`, `spanUsed`, `directReports` and a `spanBlockedReason` so the UI can show the 11th-report refusal with an enabling action (`workerReadiness` already reads these at `crew-plan.ts:1002-1004`).
- Return an assignment/delegation/verification receipt (task, worker, hours charged, fatigue after, payroll effect) into the inbox/journal. Privacy: none — farm labour data; AI cockpit calls keep autonomy labels.

## Accessibility

- Keyboard path from Crew panel to any assignment; day ring has a numeric label and text equivalent (`people-desk.tsx:771-776`); hours, fatigue and span use text + icons, not colour alone; units `h`, `¢/h`.
- The span list is a real list with counts; reduced motion updates the ring without animation (`global.css:216-218,263-264`); tooltips explain "span of control", "overtime band", "unpriced labour" (reuse `glossary.ts`).
- At 360 px payroll and availability tables reflow to cards with no horizontal overflow; `Take`/`Delegate`/`Queue` keep 44 px targets; axe serious/critical clean; the ring's accessible name is its visible value ("7 of 12 hours, 5 left"), not a bare percentage.

## Player mental model and learnability

- **Prerequisites:** the student knows work takes hours and that the crew panel assigns tasks.
- **Likely misconception:** the owner is free, so the owner should do everything. Hours are free in cash but capped at 12; fatigue and the supervision span limit one person.
- **First success:** take one task as the owner, watch the ring fill, then delegate the next and see a hired worker's hours move instead.
- **Teaching order:** day ring and hours → taking a task → 12-hour cap and fatigue → first hire → delegation and span.
- **Safe practice:** a tutorial day with a few small chores and no wage cost, so taking and delegating can be tried safely.

## Usability risks

- **Overbooking past 12 hours** - prevention: ring shows hours left and an overtime band warning at the cap; recovery: `Delegate` or `Stop for today`.
- **Expecting a wage expense for owner labour** - prevention: payroll row reads `0¢ — unpaid`; recovery: ledger explanation shows why no cash moved.
- **Delegating past the span** - prevention: `10 / 10` indicator on the card; recovery: `Queue with a foreman` / `Release a report`.
- **Queued task with an injured worker** - prevention: worker availability marks injured/ill/off (`workforce-panel.tsx:124-138`; `workerOptions` groups and disables at `entity-options.ts:115`); recovery: `Reassign`.
- **Overtime shown as settled pay** - prevention: preview labels overtime `estimate — unpaid for the owner` and shows fatigue after; recovery: evening ledger posts the settled hours.
- **`Delegate` disabled by a full span with no face reason** - prevention: button states `Span full (10 of 10)` with `Queue with a foreman` beside it; recovery: release a report and the button re-enables.

## Emotional experience and pacing

- **Before:** ownership and energy at the start of a day. **During:** the day ticking away, with a real choice between hands-on work and supervision.
- **After:** satisfaction when the evening review clears; honesty when overtime costs fatigue.
- **Peak and ending:** the evening review is the ending. Remove the feeling that the owner is a free worker.

## Juice and feedback moments

- **Task completed** (level 1): day ring advances and journal line posts; reduced motion: instant ring; sound: none.
- **12-hour cap reached** (level 1): ring turns to overtime band with a plain fatigue note; reduced motion: same; sound: none — no alarm for a planned constraint.
- **First hire** (level 2): worker card joins the crew list and span count updates; reduced motion: instant card; sound: none.

## Open questions

- Does the 12-hour cap feel like a fair day or an arbitrary wall?
- Should fatigue be a band only, or also a projected hours penalty on the next day?
- Is the unpaid-owner payroll row clear without an accounting lesson?
- Does the certification exemption need to be taught before the first spray task, or only when relevant?

## Acceptance criteria

- [ ] A student can run an owner-only day without reading JSON or a tool name.
- [ ] The owner always appears on the crew and cannot be hired, fired or promoted away.
- [ ] The 12-hour cap and fatigue are visible and enforced with a named next action.
- [ ] Owner labour appears as unpaid in payroll and mints no wage expense.
- [ ] The certification exemption is explained and applies only to the owner.
- [ ] Span of control blocks further delegation when full with a visible reason.
- [ ] An injured worker's queued task can be reassigned.
- [ ] Every assignment and refusal appears in the journal.
- [ ] The ring and payroll row show `unpaid`, never a missing wage read as zero cost of labour.
- [ ] The preview shows hours and fatigue before → after, labelled `estimate` until the day settles, and ends in a receipt.
- [ ] `Delegate` and `Hire` are never disabled without a written reason and next action.
- [ ] Owner panel and assignment dialog are axe-clean, keyboard-complete with Escape and focus return, overflow-free at 360 px.
- [ ] A test names the behaviour: the owner cannot be hired or fired, the span blocks the 11th report, and a refusal changes no hours.

## Core dependencies (out of scope)

- Wage bands, fatigue coefficients, span limits and the hour cap are engine rules (`src/farmbench/engine/...`); the UI displays published values.
- Qualification and certification logic is engine code; the UI shows the outcome and the owner-only exemption as published.
- Worker injury/illness are seeded by the engine; the owner's own health is out of scope by design.
- Off-farm income and NAV treatment are engine scoring; the Side income card (`people-desk.tsx:796-850`) only shows what is published.
