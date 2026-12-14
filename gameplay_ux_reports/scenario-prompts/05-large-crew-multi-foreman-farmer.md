# Large-crew farmer with multiple foremen - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/05-large-crew-multi-foreman-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the People desk already shows a crew hierarchy, coverage gaps, a payroll board, certification and training progress, a roster and a task queue, but spans, approvals, the review inbox with withheld pay, the payroll due date and a performance card are missing, and the hierarchy is a role-sorted list rather than an org tree.

## What the prompt asks for

- Hire a deep crew at published wages with the 10-hand cap, surge pricing and onboarding ramp understood before the first wage posts.
- Build the org: reports under the owner and under foremen, inside span of control, with the same hierarchy in the chart and the delegation status.
- Configure each worker: specialty, certification, spend limit, autonomy policy, standing duties and PPE, each with a visible effect.
- Delegate: hand a work order to a qualified, rested worker under the right supervisor, knowing before confirming whether it needs approval.
- Review the work: verify, answer blockers, clarify, refuse or reinstruct - and understand that a failed review withholds pay.
- Keep payroll and compliance current: pay before the deadline, fund workers' comp, file labour papers, keep penalties at zero.
- Keep people: watch morale, fatigue and resignation risk, and coach or warn before a good hand walks.
- Read the season: did extra hands create capacity, did delegated work settle, and did wages and compliance reconcile to cash and NAV?
- A People desk with Org chart, Crew roster, Delegation queue, Review inbox, Payroll and compliance, and Performance tabs; team badges on the map; a daily "what needs you" card.
- An AI cockpit delegation view of calls, supervisor, and rejected codes.
- A keyboard-navigable org tree, non-colour status, units, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hire with wages, cap, surge, onboarding | partial | yes | partial | `hire-worker` action (`action-catalog.ts:425`) and Shop People tab (`shop-dialog.tsx:134-150`); onboarding notes `crew-plan.ts:224-265` rendered in the roster; the 10-hand cap is engine truth (`delegation.ts:36`, `labour-management.ts:182`); surge pricing is computed (`labour-management.ts:551-689`) but never shown |
| Org chart with reports and span | partial | partial | no | `people-desk.tsx:284-360` Crew hierarchy is five role-sorted levels, not a tree, with no span counter and no assign-report action; the engine enforces spans (`delegation.ts:35-39,145-167`) |
| Configure specialty, cert, spend limit, autonomy policy, duties, PPE | partial | partial | partial | Roster shows certifications and training (`people-desk.tsx:659-722,1001-1020`); duties list at `:785-800`; spend limits and autonomy policies exist in the engine (`delegation.ts:218-265`) but have no UI |
| Delegate with an approval requirement stated first | partial | partial | partial | `worker-task-wizard.tsx:10-80` assigns a chore to a worker with hours and a wage estimate; no approval chip even though the engine returns `APPROVAL_REQUIRED` (`delegation.ts:727-730`) |
| Review inbox: verify, blocker, clarify, refuse, reinstruct, withhold pay | no | no | no | The engine review entry exists (`delegation.ts:217-265`); `people-desk.tsx:890-960` shows a task queue, not a verdict inbox; `reviewBacklog` is observed (`observe.ts:2820-2824`) but not projected |
| Payroll and compliance with due dates | partial | partial | no | `crew-plan.ts:577-601` computes hourly rates only; `people-desk.tsx:380-390` says "hourly rates only; hours and weekly cost are not projected"; labour filing alerts exist (`observe-alerts.ts:815-834`) but no compliance calendar in the People desk |
| Keep people: morale, fatigue, resignation risk, coaching | partial | partial | no | Roster flags, fatigue and morale columns (`people-desk.tsx:659-722`); `coverageGaps` (`crew-plan.ts:518-552`) names injured, ill, time-off, fatigued, low morale; no resignation-risk band or coach action |
| Read the season: capacity, settled delegation, wages reconciled to NAV | partial | partial | no | `season-recap.ts:139-163` reports money and estimated assets; no crew capacity, wage or delegation lines |
| People desk with six named tabs | partial | partial | no | One scrolling `PeopleDesk` with cards (`people-desk.tsx:540-1045`); `OfficeDialog` has a single People tab (`office-dialog.tsx:97-102`) |
| Team badges on the farm map | no | no | no | `farm-board.tsx` renders fields, herd chips and buildings only; no team association |
| Daily "what needs you" card | partial | partial | no | `suggestions.ts:276-289` has a crew-rest suggestion when a worker's fatigue is 70+; no review, payroll or span entries |
| AI delegation view | no | no | no | `AIScreen.tsx:806-825` raw logs; `decision-trace-panel.tsx` groups by tool with codes but no supervisor chain |
| Empty state | yes | yes | n/a | "No workers are employed yet" (`people-desk.tsx:304`) and the roster empty text |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- `people-desk.tsx:284-360` cannot show the org the engine actually enforces: spans (`delegation.ts:35-39`), cycles and non-foreman supervisor refusals (`delegation.ts:145-167`) are invisible, and there is no Assign report action in the chart.
- `delegation.ts:217-265` review logic and `delegation.ts:727-730` approval logic have no UI; `observe.ts:2820-2824` already publishes `reviewBacklog` with task ids that nobody reads.
- `crew-plan.ts:577-601` payroll is an hourly-rate table; the due date, wages payable, penalty and withholding live in labour state (`observe-alerts.ts:3737-3771`) and never reach the desk.
- Spend limits, autonomy policies and PPE are engine concepts with no surface.
- No compliance calendar, even though filings drive alerts (`observe-alerts.ts:815-834`).
- `worker-performance.ts` exists but no performance card renders quality, reliability and review discipline as separate scores.
- `worker-task-wizard.tsx:10-25` hard-codes a chore list in the frontend; it can drift from the engine's task kinds and does not offer duties from the roster.
- `farm-board.tsx` has no team badges, so the map cannot show which crew owns which field.
- `suggestions.ts` never surfaces the review backlog, payroll due date, span pressure or resignation risk.
- The People desk is a long scroll with no hierarchy between "needs you now" and "reference", against the one-screen rule for a deep crew.

## Proposed UX

- **People desk with tabs:** Org, Roster, Delegation, Review, Payroll, Performance. A badge on each tab carries its count, and Review leads when anything is waiting.
- **Org chart:** a keyboard tree - owner at the centre, foremen one ring out, hands beneath - with a span counter on every node ("4 of 5 reports") and a plain sentence when an assignment is refused. Selecting a node shows the worker card.
- **Delegation queue:** proposed, queued and running tasks with worker, supervisor, waiting reason (qualification, approval, rest, span) and an approval chip; one button confirms or requests approval.
- **Review inbox:** tasks waiting on you, newest risk first; each opens a short thread with what was done, the worker's note, a verdict control (verify, clarify, refuse, reinstruct) and the pay consequence. A failed review shows "pay withheld" with a link to the task.
- **Payroll card:** accrued wages, review withholding, comp premium, due date and a single Pay action with a receipt preview that reconciles line by line.
- **Compliance calendar:** each filing with due date, status and penalty exposure.
- **Performance card:** quality, reliability and review discipline as three scores with sample sizes, never one blended number.
- **Roster:** "needs attention" first, with role, wage, skill, certifications, spend limit, fatigue, morale band and today's task.
- **After any action:** a journal line, an inbox result linked to the worker or task, cash and withholding deltas, and the queue updated.
- **Empty state:** "No crew yet. Hire your first hand, then a foreman when the work outgrows you."

## Data and server needs

- Project the existing observation fields into a typed `PeopleDesk` slice: `foremanAllowlist`, `foremanBlockedOperations`, `taskKindMinSkill` and `reviewBacklog` (`observe.ts:2816-2824`), plus `readiness.crew` which the desk already reads (`people-desk.tsx:545-551`).
- Add span counts and the org edges from `orgChart` (`delegation.ts`) as a server-side read projection; do not let the UI infer the tree from role strings.
- Expose payroll state: `payrollDueDay`, `wagesPayableCents`, overdue days, penalty assessed and withholding (`observe-alerts.ts:3737-3771`).
- Expose compliance filings with due date, status and penalty from `labourComplianceObservation` (`observe-alerts.ts:3753-3781`).
- Expose worker performance scores from `worker-performance.ts`, each with its sample size.
- Expose spend limits, autonomy policy and PPE per worker from the worker seam.
- Add an entity reference to `InboxEntryView` (`protocol.ts:1160-1170`) so results link to a worker or task.
- Keep `redactSeeds` in force; wages and performance fields must survive redaction.

## Accessibility

- The org chart must be a keyboard tree (arrows, Home/End) with focus announced as "foreman, 3 of 5 reports".
- Never colour-only: span, approval, fatigue and morale carry an icon and a word.
- Money in tabular figures with units; hours and dollars are never mixed in one field.
- Message threads are plain text with a visible sender and day.
- Reduced motion removes node animations and count-ups; the numbers are final.
- 8th-grade copy; span of control, withholding and comp premium explained on first use.

## Player mental model and learnability

- **Prerequisites:** the student knows work takes time and people, that people get tired, and that a manager can only watch so many reports.
- **Likely misconception:** more hires always means more output. The org chart must show span, qualification and rest as the real limits, and the queue must show work waiting on a person rather than on the field.
- **First success:** hiring the first foreman and watching two hands' tasks flow through them without the owner touching them.
- **Teaching order:** hire -> assign a report -> delegate one task -> review it -> pay payroll -> file the first paper.
- **Safe practice:** practice mode with a small crew; reassignment is reversible; hiring is always previewed.

## Usability risks

- **A foreman looks idle while hands sit queued** - prevention: the queue names the blocker (qualification, approval, rest, span); recovery: reassign, approve or promote another foreman.
- **Payroll is a surprise** - prevention: accrual and due date visible every day, with the withholding line; recovery: the receipt reconciles to the card.
- **A rejected task reads as lost work** - prevention: rejection keeps the task and names the next action; recovery: reinstruct from the thread.
- **The span limit reads as a bug** - prevention: the chart shows "4 of 5" on the node; recovery: promote a foreman or move a report.
- **A withholding is read as a fee** - prevention: the payroll receipt labels it "review withholding" with the failed-task link; recovery: open the task and re-review.

## Emotional experience and pacing

- **Before:** responsibility - you are about to be someone's boss.
- **During:** attention to fit, fairness and fatigue while assigning and reviewing.
- **After:** pride when a team clears a queue you barely touched; concern when a hand is hurt or a review fails.
- **Peak and ending:** the peak is the first fully delegated day; the ending is the season conduct summary. Remove micromanagement: delegation should feel like the point, not a tax.

## Juice and feedback moments

- **Delegation accepted** (level 1): the task chip moves from your queue to the worker row and settles as "queued"; reduced motion: static chip; sound: none.
- **Foreman promoted** (level 3, milestone): the org chart reflows once and the new span counter appears; reduced motion: instant reflow; sound: one warm chord, opt-in.
- **Payroll settles** (level 2): the cash row and liability row settle together and the receipt lists each line; reduced motion: final numbers; sound: a soft ledger click, opt-in.
- **Critical review closed** (level 2): the inbox row clears and the held pay releases with a visible delta; reduced motion: static release; sound: one clean tick, opt-in.

## Open questions

- How many workers before the roster needs a portfolio view instead of a table?
- Should the review inbox be first-in-first-out or ranked by risk and money?
- How much personality per worker is useful before it distracts from the management read?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The org chart shows each node's span and refuses a cycle or unknown manager in plain language.
- [ ] Delegation states, before confirming, whether approval is required and why.
- [ ] An exhausted worker has a visible rest path and the queued task survives it.
- [ ] Payroll shows the due date, withholding and premium before payment, and the receipt reconciles.
- [ ] A failed review withholds pay and links back to the task.
- [ ] Each labour filing shows its due date, status and penalty exposure.
- [ ] The season summary reconciles wages, penalties and completed work to cash and NAV.

## Core dependencies (out of scope)

- Span-of-control limits, the foreman task allowlist, approval rules and delegation quality are engine rules; the UI displays them and never recomputes them.
- Payroll settlement, workers' comp, penalties and filing deadlines are engine/Night truth.
- Morale, resignation risk, injury and scheduling capacity are engine models; the UI shows their bands and results.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - `people-desk.tsx:284-360` cannot show the org the engine actually enforces: spans (`delegation.ts:35-39`), cycles and non-foreman supervisor refusals (`delegation.ts:145-167`) are invisible, and there is no Assign report action in the chart.
  - `delegation.ts:217-265` review logic and `delegation.ts:727-730` approval logic have no UI; `observe.ts:2820-2824` already publishes `reviewBacklog` with task ids that nobody reads.
  - `crew-plan.ts:577-601` payroll is an hourly-rate table; the due date, wages payable, penalty and withholding live in labour state (`observe-alerts.ts:3737-3771`) and never reach the desk.
  - Spend limits, autonomy policies and PPE are engine concepts with no surface.
  - No compliance calendar, even though filings drive alerts (`observe-alerts.ts:815-834`).
  - `worker-performance.ts` exists but no performance card renders quality, reliability and review discipline as separate scores.
  - `worker-task-wizard.tsx:10-25` hard-codes a chore list in the frontend; it can drift from the engine's task kinds and does not offer duties from the roster.
  - `farm-board.tsx` has no team badges, so the map cannot show which crew owns which field.
  - `suggestions.ts` never surfaces the review backlog, payroll due date, span pressure or resignation risk.
  - The People desk is a long scroll with no hierarchy between "needs you now" and "reference", against the one-screen rule for a deep crew.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
