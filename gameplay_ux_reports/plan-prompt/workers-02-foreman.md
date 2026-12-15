# Foreman - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-02-foreman.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a foreman has a crew card, a five-person span badge, a delegation-policy card with tonight's auto-verify/fail-closed projection and a working review board, but the allowlist and blocked spray/harvest list are never shown, the policy form is a bare number and checkbox with no explanation of what it authorises, direct reports are a count with no names, and nothing tells the player a foreman cannot review until a policy is granted.

## What the prompt asks for

- The foreman as a distinct supervisor: hired or promoted, span of five, defined allowed tasks; blocked operations shown clearly (spray and harvest are not the foreman's to run); review authority explicit and revocable as a policy with a review threshold and an auto-verify switch; fail-closed review taught (critical work without a review does not quietly complete); the human side kept (wages, morale, no-show, injury and resignation affect the plan).
- Guided Farm: a foreman card with span usage and a `Review authority: not granted` chip, a delegation board, suggestion cards, journal and inbox; Manual: `Crew` panel -> Foreman detail (Overview, Tasks, Autonomy, Review queue, Payroll, History), `More Tools` -> `Labour` and `Delegation` for hire/promote, policy, verify and coach; AI cockpit: a `Crew` job view with assignments, policy, reviews and `not authorised` refusals.
- Actions: hire foreman, promote to foreman, assign task, set autonomy policy, review task, coach/warn, fire foreman. Autonomy dialog: a bounded 0-100% threshold slider with a sentence per stop; auto-verify a toggle whose floor is stated, off by default; `Grant` disabled until the summary is shown.
- Pickers, not ids, for task and worker; wages bounded by the role band.
- Foreman card: name, role, span `3 / 5`, wage, morale band, fatigue, availability, policy chip (`No review authority`, `Review from 60%`, `Auto-verify on`).
- Allowlist panel: allowed chore chips and a blocked list (spray, harvest) with a lock icon and reason.
- Review queue: task, worker, score, `Approve`/`Reject`, and the consequence of each.
- Payroll card with wage, penalties, comp premium and morale effect; history of assignments, reviews and policy changes.
- Before assigning: allowed/blocked, span left, availability. Before granting: exactly what the threshold and auto-verify authorise. After a review: result, journal, worker status.
- Warnings: span full, review backlog growing, fatigue high, morale low, policy unset while critical work waits.
- Never hide the spray/harvest block or that unreviewed critical work is failing closed.
- The autonomy dialog prints what stays owner-only (spray, harvest, quarantine release) before `Grant`; the receipt keeps the policy chip, score, task, worker and next state with `Review another` and `Done`.
- Failure recovery for unauthorised review, blocked spray/harvest, full span, failed review, no-show and resignation; refusals keep the queue and change no cash.
- Accessibility: keyboard path, text + icons, slider stops announced as sentences, units, reduced motion, tooltips for span/threshold/auto-verify/fail-closed, 360 px reflow, axe clean.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Foreman card with span, wage, morale, fatigue, availability | partial | partial | no | The worker card shows the `Foreman` badge, span `n / m`, wage, fatigue, morale, no-show and flags (`people-desk.tsx:299-368`); the hierarchy card lists the role level (`people-desk.tsx:501-557`); no policy chip on the card |
| Policy chip (`No review authority`, `Review from 60%`, `Auto-verify on`) | partial | partial | no | The chip states live on the separate policy card (`people-desk.tsx:592-606`), not the foreman card |
| Span of five visible and enforced | yes | partial | no | Engine span is 5 for foremen (`delegation.ts:38-39`), enforced in `assignReport` (`delegation.ts:244-252`); the UI shows the badge (`people-desk.tsx:353-357`) |
| Direct reports listed | no | no | no | The engine publishes each foreman's report array (`observe-views.ts:4770-4772`), but the worker projection copies only `spanUsed`/`spanLimit` (`observation.ts:4527-4538`), and `workerReadiness` reads a numeric `directReports` that is never sent (`crew-plan.ts:1000`) |
| Allowed and blocked task lists shown | no | no | no | `foremanAllowlist` and `foremanBlockedOperations` are published (`observe-views.ts:4907-4908`) but no component reads them; the allowlist is 9 chores and the blocked list is spray/harvest (`delegation.ts:666-694`) |
| Policy granted only through a dialog, effects explained | partial | partial | no | `set_autonomy_policy` exists (`labor-performance.ts:66-107`) and the policy card explains the floor in a footnote (`people-desk.tsx:668-673`); the form is a generic number + boolean with no slider, per-stop sentence or pre-grant summary |
| Review refused without a policy, with the grant action | partial | partial | no | The engine refuses with `FOREMAN_NOT_AUTHORISED` and the tool adds `enablingTool: set_autonomy_policy` (`delegation.ts:383-394`; `registry/delegation.ts:105-112`); the sentence falls back to humanised code (`language.ts:377-391`) and the refusal is shown in the outcome banner (`outcome-banner.tsx:535-556`) |
| Critical unreviewed work fails closed and is visible | partial | partial | no | The Night pass fails it closed (`delegation.ts:585-...`); the review backlog banner lists ids and says critical work waits (`people-desk.tsx:1297-1311`); the queue is not sorted critical-first and no row shows a score |
| Auto-verify only above the configured score | partial | partial | no | `nightAutoVerify` requires auto-verify and the threshold (`delegation.ts:480-503`); manual foreman review also requires `autoVerify` (`delegation.ts:383-394`); the UI never shows the score of a task |
| Review queue with Approve/Reject and consequence | partial | partial | no | Lanes and buttons exist (`people-desk.tsx:1312-1395`), with a note that the engine still applies the reviewer and autonomy gates (`1416-1419`); the consequence of each outcome is not stated |
| Tonight's projection | yes | yes | - | The policy card shows pending critical -> auto-verified / fail closed, labelled a projection (`people-desk.tsx:614-623`; `delegation.ts:528-583`) |
| Payroll card with wage, penalties, comp premium, morale effect | partial | partial | - | Payroll board has rate, hours, overtime, accrued and withheld (`people-desk.tsx:995-1167`); comp premium and morale effect are not shown |
| History of assignments, reviews and policy changes | partial | partial | no | Crew records and record details (`people-desk.tsx:1685-1808`); no per-worker history page |
| Hire or promote foreman from the card | partial | partial | no | `promote_worker` (`labor.ts:773-820`) and `hire_worker` role foreman (`labor.ts:343-351`); the per-worker verbs pick train/assign/review only (`people-desk.tsx:157-167`), so promote is buried in quick actions |
| Warnings: span full, backlog, fatigue, morale, policy unset | partial | no | no | Span and morale badges (`people-desk.tsx:353-367`); backlog banner (`1297-1311`); no policy-unset warning and no fatigue threshold tied to review |
| Refusals with recovery | partial | partial | no | `SPAN_EXCEEDED`, `FOREMAN_NOT_AUTHORISED`, `AUTONOMY_POLICY_BLOCKED`, `MANAGER_EXHAUSTED`, `NOT_TASK_MANAGER` and `TASK_NOT_REVIEWABLE` have no `language.ts` copy; the enabling tool appears only when supplied (`registry/delegation.ts:105-112`) |
| Picker over id for review and assignment | partial | partial | no | Workers are grouped by availability with reasons (`entity-options.ts:70-120`); task ids are typed unless opened from a board row (`people-desk.tsx:1284-1290`) |
| AI cockpit crew view | no | no | no | `hire_worker`, `train_worker` and `assign_task` group under `workers` (`decision-trace.ts:49-54`); `verify_task`, `set_autonomy_policy`, `promote_worker`, `assign_report` and `delegate_work_order` fall into `other` (`decision-trace.ts:91-100`); counts and errors only (`decision-trace-panel.tsx:295-380`) |

## Gaps

- **The allowlist is dead data.** `foremanAllowlist` and `foremanBlockedOperations` are projected (`observe-views.ts:4907-4908`) and enforced (`delegation.ts:666-694`), but no UI reads them; the player learns the block only from a refusal.
- **No policy chip on the foreman card.** The card shows span, wage, fatigue and morale, while authority lives in a different card (`people-desk.tsx:290-483` vs `559-677`).
- **The policy form is a bare schema form.** No 0-100 slider, no sentence per stop, no statement of the auto-verify floor, no summary before `Grant`, no owner-only list (spray, harvest, quarantine release); the threshold is a 0..1 number (`worker-performance.ts:220-226`) rather than the prompt's 0-100 slider.
- **Auto-verify semantics are under-explained.** The engine requires `autoVerify` for *any* foreman review, manual or Night (`delegation.ts:383-394, 480-503`), but the card note only describes it as a review floor (`people-desk.tsx:668-673`); a foreman with a threshold but auto-verify off is effectively still unauthorised.
- **No report list.** The org chart knows each foreman's direct reports (`delegation.ts:97-118`) and the observation carries the array (`observe-views.ts:4770-4772`), but the worker projection drops it (`observation.ts:4527-4538`), so the card shows only `spanUsed`/`spanLimit` (`people-desk.tsx:353-357`).
- **No score on the review row.** The review score is the thing the threshold acts on (`worker-performance.ts:86-106`) and the readiness row can publish it (`observe-views.ts:4775-4781`), yet the board shows only progress, attendance, quality and review state (`people-desk.tsx:1346-1366`).
- **No `Not scored` state.** `taskReviewScore` always returns a number; the UI has no way to say an unscored task cannot satisfy auto-verify.
- **Critical work is not ordered first.** The backlog banner lists ids (`people-desk.tsx:1297-1311`), but lanes keep input order (`crew-plan.ts:361-372`), so a critical ticket waits behind routine ones.
- **Promote is hidden.** `promote_worker` exists (`labor.ts:773-820`) but there is no `Promote to foreman` CTA on a hand's card; the verbs are train/assign/review (`people-desk.tsx:157-167`).
- **Span refusals read as codes.** `SPAN_EXCEEDED` (`delegation.ts:251`) has no plain copy; `language.ts` falls back to `Span exceeded.` with no next action.
- **No policy-unset warning while critical work waits.** The backlog banner says a manager is needed but not that the manager has no policy (`people-desk.tsx:1307-1309`).
- **No per-worker history.** Reviews and policy changes live in generic records (`people-desk.tsx:1685-1808`).
- **The AI trace cannot group foreman decisions** (`decision-trace.ts:91-100`).

## Proposed UX

- **Foreman card** (People desk, foreman first in the hierarchy): name, `Foreman`, span `3 / 5`, wage, morale band, fatigue, availability and a **policy chip** with three states: `No review authority` (outline), `Review from 60%` (secondary), `Auto-verify on` (primary). The chip is the button that opens the autonomy dialog.
- **Allowlist panel** under the card, collapsed by default: allowed chips (`Water rounds`, `Records filing`, `Parts run`, `Forage check`, `Feeding assist`, `Fence patrol`, `Ditch mowing`, `Lane/culvert check`, `Water round`) and a blocked list `Spray 🔒`, `Harvest 🔒` with `The foreman cannot run or delegate these; the owner or a certified operator must.` (`delegation.ts:666-694`).
- **Reports list**: each direct report as a row with role, fatigue and a `Reassign` verb; `Span 3 of 5` in the heading.
- **Autonomy dialog**:
  - A 0-100 slider with a sentence per stop (`Review almost everything` under 60, `Balanced` from 60, `Auto-verify only near-certain work` from 90), using the same words as `thresholdMeaning` (`crew-plan.ts:1080-1084`).
  - An `Auto-verify` toggle, off by default, with `Without this, your foreman still cannot approve work - even manually.`
  - A summary panel shown before `Grant` is enabled: `Your foreman may approve critical work scoring at or above 60%. Spray, harvest and quarantine release stay with you.`
  - Footer: `3 overdue critical tasks tonight -> 2 auto-verified, 1 fails closed` from the existing projection (`delegation.ts:528-583`).
- **Review queue**: rows sorted critical-first and by score, each with `TASK-... · Dana · score 0.72 · critical`, `Approve` and `Reject` with their consequences (`approve: the task closes and the wage hold releases`; `reject: returns to the worker with 1 h rework`), and `Not scored` where no score exists.
- **Fail-closed banner** when critical work lacks a policy: `2 critical tasks will fail closed tonight - grant review authority` with a `Grant` button.
- **Primary flow**: hire or promote -> assign a routine task -> the policy chip says `No review authority` -> open it -> read the summary -> `Grant` -> the backlog clears -> a failed review returns the task with `Reassign` and `Coach`.

## Data and server needs

- Surface `foremanAllowlist`, `foremanBlockedOperations` and per-worker `directReports` names in the People desk (`observe-views.ts:4907-4908, 4770-4772`); the worker projection drops the report array today (`observation.ts:4527-4538`).
- Project the review score for every task in the review queue (`worker-performance.ts:86-106`), not only one pending critical task per worker (`observe-views.ts:4775-4781`).
- Add the auto-verify floor and a `policySummary` string to the readiness policy row, or derive it from the existing `reviewThreshold`/`autoVerify` (`delegation.ts:528-583`).
- Sort the review backlog critical-first in the projection or the client (`crew-plan.ts:361-372`).
- Add `language.ts` entries for `SPAN_EXCEEDED`, `FOREMAN_NOT_AUTHORISED`, `AUTONOMY_POLICY_BLOCKED`, `MANAGER_EXHAUSTED`, `NOT_TASK_MANAGER` and `TASK_NOT_REVIEWABLE`.
- Add a `workers`/`delegation` group for the foreman tools in the AI trace (`decision-trace.ts:91-100`).
- Expose the comp premium and morale effect on the payroll row (`people-desk.tsx:995-1167`).

## Accessibility

- Span and policy states are text plus icons, never colour alone (`people-desk.tsx:353-367`).
- The slider announces each stop as its sentence, and its accessible name matches the visible stop text.
- The allowlist and blocked list are real lists with headings; the lock is an icon plus the word `blocked`.
- Wages and hours carry units (`¢/h`, `h`); the payroll table keeps tabular figures and a caption (`people-desk.tsx:1067-1072`).
- Keyboard path: crew panel -> foreman card -> policy chip -> dialog -> `Grant`; Escape closes with a discard guard and focus returns to the chip (`action-dialog.tsx:215-235`).
- Reduced motion: no queue animation; the projection text updates in place.
- At 360 px the allowlist/blocked chips and the review queue reflow to one column; the slider, toggle and queue buttons keep 44 px targets.
- Axe serious/critical clean on the foreman card and the autonomy dialog.

## Player mental model and learnability

- **Prerequisites:** the student knows tasks can be delegated and reviewed, and has hired at least two workers.
- **Likely misconception:** a foreman can approve anything. The foreman has a five-person span, a task allowlist, and no review authority until a policy is granted.
- **First success:** promote or hire a foreman, assign a routine task, grant a review threshold, and watch the backlog clear.
- **Teaching order:** the foreman card and span, allowed versus blocked tasks, the autonomy policy, then the review queue.
- **Safe practice:** the first policy is granted on routine chores with the owner able to override, so a wrong threshold costs little.

## Usability risks

- **Assigning spray or harvest to the foreman** - prevention: the blocked list with a lock and reason; recovery: `Reassign` to the owner or an operator.
- **Expecting a review without a policy** - prevention: the chip reads `No review authority`; recovery: the refusal links to `Grant review authority`.
- **Setting auto-verify without understanding the floor** - prevention: each slider stop is a sentence and the summary precedes `Grant`; recovery: change the policy at any time.
- **Assuming unreviewed critical work will finish** - prevention: critical tasks show as failing closed; recovery: the queue lists them first.
- **A missing review score read as 0 and auto-approved** - prevention: unscored work shows `Not scored` and never satisfies auto-verify; recovery: it queues for a human first.
- **The autonomy dialog trapping focus with unsaved changes** - prevention: Escape closes it with a discard guard; recovery: focus returns to the policy chip with the old value intact.

## Emotional experience and pacing

- **Before:** relief at the idea of a right hand.
- **During:** the tension of deciding how much trust to hand over.
- **After:** satisfaction when the backlog clears; a sharp lesson when a review fails.
- **Peak and ending:** granting the policy and clearing the first backlog is the peak; the payroll card is the ending. Remove the feeling that delegation is a loss of control.

## Juice and feedback moments

- **Policy granted** (level 1): the chip changes from `No review authority` to the threshold text; reduced motion: same; sound: none.
- **Review passed** (level 2): the task leaves the queue and the worker status updates; reduced motion: instant queue change; sound: none.
- **Review failed** (level 1): the task returns to the worker with the reason and a `Reassign` link; reduced motion: same; sound: none.

## Open questions

- Is a 0-100% review threshold meaningful to a student, or should it be a plain risk level?
- Do students trust auto-verify once they understand the floor?
- Should blocked tasks be visible on the assignment sheet before the player tries?

## Acceptance criteria

- [ ] A student can hire or promote a foreman without reading JSON or a tool name.
- [ ] The span of five is visible and enforced.
- [ ] Allowed and blocked task lists are shown before assignment.
- [ ] Review authority is granted only through the policy dialog, with its effects explained.
- [ ] Without a policy, a review attempt is refused with the enabling action in plain words.
- [ ] Critical unreviewed work fails closed and is visible, ordered first in the queue.
- [ ] Auto-verify only approves work above the configured score.
- [ ] Wages post once and morale/no-show effects are visible.
- [ ] The result appears in the journal/inbox and a refusal changes nothing.
- [ ] The autonomy dialog states, before `Grant`, what the threshold and auto-verify authorise and what remains owner-only.
- [ ] An unscored task reads `Not scored` and is never auto-verified; a policy grant ends in a receipt with the new chip.
- [ ] The threshold slider is bounded 0-100 with a sentence per stop and a keyboard path on every stop.
- [ ] The foreman card and autonomy dialog are axe clean, Escape-safe with focus return, and overflow-free at 360 px.
- [ ] A test names the behaviour: no policy means the review is refused with the grant action, and spray/harvest cannot be assigned.

## Core dependencies (out of scope)

- Span limits, allowlist/blocklist, review scoring and the override floor are engine rules (`delegation.ts:35-76, 666-694`; `worker-performance.ts:86-106`).
- Wage bands, payroll penalties and workers' comp are engine and catalog values (`labor-payroll.ts:19-...`).
- Morale, resignation and no-show probabilities are engine calibration (`crew-morale.ts`).
- Injury seeding is engine-owned; the foreman's life outside work is out of scope by design.
