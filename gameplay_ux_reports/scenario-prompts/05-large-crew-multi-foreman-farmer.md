# Large-crew farmer with multiple foremen - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/05-large-crew-multi-foreman-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the People desk already carries a seniority hierarchy, worker readiness with span counters, a four-lane delegation board with approve/reject, payroll accrual and withholding, labour penalties and a review backlog, but there is no org chart with span per node, no approval requirement stated before delegating, no per-task review thread, no hire-cap or surge-pricing read, and no performance card that keeps quality, reliability and review discipline apart.

## What the prompt asks for

- Hire a deep crew at published wages, understand the 10-hand cap, surge pricing and the onboarding ramp before the first wage posts.
- Build the org: assign reports under the owner and foremen, stay inside span of control, see the same hierarchy in chart and status.
- Configure each worker: specialty, certification, spend limit, autonomy policy, standing duties and PPE, each with a visible effect.
- Delegate a work order to a qualified, rested worker under the right supervisor, knowing before confirming whether it needs approval.
- Review the work: verify, answer blockers, clarify, refuse, reinstruct - knowing a failed review withholds pay.
- Keep payroll and compliance current: pay before the deadline, fund comp, file papers, keep penalties at zero.
- Keep people: watch morale, fatigue and resignation risk, coach or warn before a good hand walks.
- Read the season: did extra hands create capacity, did delegated work settle, did wages and compliance reconcile to cash and NAV?
- A People desk with Org chart, Crew roster, Delegation queue, Review inbox, Payroll and compliance, and Performance tabs.
- Before-confirm deal copy and an in-dialog receipt after verifying or paying payroll.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hire at published wages with cap, surge, ramp | partial | partial | no | Hire is a generic action; the roster table shows wage, skill, flags and an onboarding note (`people-desk.tsx:1593-1681`; `crew-plan.ts:257-302`); no 10-hand cap or surge price is read anywhere |
| Build the org with span limits | partial | partial | no | Seniority levels from role words (`people-desk.tsx:501-558`; `crew-plan.ts:511-580`); span used/limit badges on worker cards (`people-desk.tsx:353-357`); no node-per-report chart and no cycle display |
| Configure specialty, certs, spend limit, policy, duties | partial | partial | no | Specialty, certs, spend limit, qualified operations and blocked capabilities on the card (`people-desk.tsx:290-492`); autonomy policy card with `set_autonomy_policy` (`559-678`); duties list (`1209-1263`) |
| Delegate with qualification, rest, supervisor, approval | partial | partial | no | Guided task wizard (`worker-task-wizard.tsx:35-...`); delegation board lanes (`people-desk.tsx:1265-1423`); approval is only implied by the spend limit, never stated in the delegate preview |
| Review: verify, blockers, clarify, refuse, reinstruct | partial | partial | no | Approve/Reject buttons open `verify_task` (`people-desk.tsx:1284-1290`, `1367-1388`); critical backlog banner (`1297-1311`; `protocol.ts:4177-4181`); no per-task thread, blocker answer or reinstruct |
| Payroll and compliance current | yes | yes | no | Payroll board with due date, withholding, overdue days (`people-desk.tsx:995-1169`; `crew-plan.ts:752-804`); obligations with penalties, reserve and filings (`people-desk.tsx:898-993`); labour desk slice (`protocol.ts:1731-1749`) |
| Keep people: morale, fatigue, resignation | partial | partial | no | Fatigue band and morale badge on the card (`people-desk.tsx:339-367`); coverage gaps for injured, ill, fatigued and low morale (`crew-plan.ts:624-663`); no resignation risk |
| Season reconciliation of wages and completed work | partial | partial | no | Recap shows money settled/estimated and decisions (`season-recap.tsx:143-184`); no wage, penalty or completed-work reconciliation |
| People desk tabs (Org, Roster, Delegation, Review, Payroll, Performance) | partial | partial | no | One long page with every card stacked (`people-desk.tsx:1511-1937`); no tabs, and no Performance card |
| Deal visible and in-dialog receipt | yes | yes | partial | Preview and receipt stages (`action-dialog.tsx:86-164`); the payroll button opens the generic form (`people-desk.tsx:1051-1060`) |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- No org chart exists: `CrewHierarchyCard` renders five flat seniority lists (`people-desk.tsx:501-558`) from a role-word classifier (`crew-plan.ts:532-580`); there is no owner center, no report edges and no span counter per node.
- Span is shown but never enforced in the UI: the worker card prints "Span 2 / 4" (`people-desk.tsx:353-357`) while the assign action is a free form; a cycle refusal is only an engine error.
- The delegate preview never states whether approval is required or why: spend limit appears on the worker card (`people-desk.tsx:383-385`) and the policy card shows `pendingCritical` and projected auto-verify (`crew-plan.ts:1091-1118`), but the confirm step does not join them.
- There is no review thread: the board's Approve/Reject opens a prefilled verify action (`people-desk.tsx:1284-1290`), and the worker's note, attendance and quality are read-only text (`1346-1366`); blockers cannot be answered or the task reinstructed.
- Withheld pay is not linked to the task that caused it: `payrollHold` sums `withheldPayCents` (`crew-plan.ts:790-804`) and the board prints it (`people-desk.tsx:1041-1045`), but no row opens the failed task.
- No hire economics are surfaced: the roster has wage per hour (`people-desk.tsx:1613-1656`) but no cap, no surge multiplier and no onboarding cost preview; the onboarding note is a sentence, not a cost.
- Resignation risk is absent; `coverageGaps` covers injury, illness, leave, fatigue and low morale (`crew-plan.ts:629-663`) but nothing projects a walk-out.
- The whole desk is one stack of twelve cards (`people-desk.tsx:1511-1937`), so a player with a full crew scrolls past the delegation board to reach payroll.
- The season summary has no crew section: no wages paid, no penalties, no completed or verified tasks (`season-recap.tsx:160-184`).
- The payroll receipt is generic: `PayrollBoardCard` opens the action dialog (`people-desk.tsx:1051-1060`) but nothing reconciles the receipt's lines to the board's accrual and withholding.

## Proposed UX

- **People desk with six tabs:** Org, Roster, Delegation, Review, Payroll, Performance. One badge per tab shows what needs the player (unreviewed tasks, payroll due, span warning, resignation risk), and the dock carries the top action.
- **Org tab:** the owner at the centre with foremen one ring out and hands under them on wide screens; below 480 px it collapses to an indented tree list. Every node prints "4 of 4 reports". A refused assignment (cycle, unknown manager) shows a plain sentence and highlights the cycle.
- **Roster tab:** one row per worker - role, wage, skill, certifications, spend limit, fatigue, morale band and today's task - sorted "needs attention" first, with a "ramping up for N more days" note from `onboardingNote` (`crew-plan.ts:257-302`).
- **Delegation tab:** proposed, queued and running tasks with worker, supervisor, waiting reason and an approval chip. The delegate dialog restates the task, the worker's qualification and rest, the supervisor, whether approval is required and why, the span slot used and the wage effect before Confirm.
- **Review tab:** the inbox ranked by risk and money; each task opens a short thread - what was done, the worker's note, the verdict buttons, a blocker reply box and a reinstruct action - with the pay consequence stated before the verdict.
- **Payroll tab:** accrued wages, review withholding with links to the failed tasks, comp premium, due date and one Pay action whose receipt reconciles line by line.
- **Performance tab:** quality, reliability and review discipline as three separate scores, each with its sample size, never one blended number.
- **Primary flow:** People badge -> Review tab -> open a critical task -> read the thread -> reinstruct or verify -> receipt with released or withheld pay -> back to the queue.

## Data and server needs

- Expose the hire cap, surge multiplier and onboarding cost in the labour or readiness projection (`protocol.ts:1731-1749`) and show them in the hire preview.
- Publish report edges (workerId -> managerId) so the org chart can be drawn; `crewHierarchy` currently infers levels from role words (`crew-plan.ts:566-580`).
- Add an `approvalRequired` and `approvalReason` to the delegate preview details (`PreviewResult.details`, `protocol.ts:4245-4258`).
- Publish per-task withholding (taskId, amount, reason) so payroll rows can link to the failed review (`crew-plan.ts:790-804` sums it today).
- Publish resignation risk or morale trend on the readiness crew entry, or declare it not modelled.
- Add a crew section (wages, penalties, tasks verified) to the season recap projection (`season-recap.ts:1-80`).

## Accessibility

- The org tree is keyboard-navigable as a tree (arrows, Home/End), with focus announced as "foreman, 3 of 4 reports".
- Never colour-only: span, approval, fatigue and morale carry an icon and a word (`people-desk.tsx:339-367`).
- Money in tabular figures with units; hours and dollars never share a field (`people-desk.tsx:1051-1069`).
- Message threads are plain text with a visible sender and day.
- Reduced motion removes node animations and count-ups; numbers are final (`global.css:216-263`).
- 360 px: the org chart falls back to the indented tree list with the same span counters, the roster becomes one card per worker, and no table forces horizontal page scroll (`people-desk.tsx:1603-1673` already wraps its table in an overflow container).

## Player mental model and learnability

- **Prerequisites:** work takes time and people, people get tired, and a manager can only watch so many reports.
- **Likely misconception:** that more hires always means more output. The org chart must show span, qualification and rest as the real limits, and the queue must show work waiting on a person rather than on the field.
- **First success:** hiring the first foreman and watching two hands' tasks flow through them without the owner touching them.
- **Teaching order:** hire -> assign a report -> delegate one task -> review it -> pay payroll -> file the first paper.
- **Safe practice:** practice mode with a small crew; reassignment is reversible; hiring is always previewed.

## Usability risks

- **A foreman looks idle while hands sit queued** - prevention: the queue names the blocker (qualification, approval, rest, span); recovery: reassign, approve or promote another foreman.
- **Payroll is a surprise** - prevention: accrual and due date visible every day, with the withholding line; recovery: the receipt reconciles to the card.
- **A rejected task reads as lost work** - prevention: rejection keeps the task and names the next action; recovery: reinstruct from the thread.
- **The span limit reads as a bug** - prevention: the chart shows "4 of 4" on the node; recovery: promote a foreman or move a report.
- **A withholding is read as a fee** - prevention: the payroll receipt labels it "review withholding" with the failed task link; recovery: open the task and re-review.
- **A blank certification cell reads as "certified for anything"** - prevention: "No certificate - tasks needing one are hidden", not an empty cell; recovery: the worker record lists the tasks they may take.

## Emotional experience and pacing

- **Before:** responsibility - you are about to be someone's boss.
- **During:** attention to fit, fairness and fatigue while assigning and reviewing.
- **After:** pride when a team clears a queue you barely touched; concern when a hand is hurt or a review fails.
- **Peak and ending:** the peak is the first fully delegated day; the ending is the season conduct summary. Remove the feeling of micromanagement - delegation should feel like the point, not a tax.

## Juice and feedback moments

- **Delegation accepted** (level 1): the task chip travels from your queue to the worker row and settles as "queued"; reduced motion: static chip; sound: none.
- **Foreman promoted** (level 3, milestone): the org chart reflows once and the new span counter appears; reduced motion: instant reflow; sound: one warm chord, opt-in.
- **Payroll settles** (level 2): the cash row and the liability row settle together and the receipt lists each line; reduced motion: final numbers; sound: a soft ledger click, opt-in.
- **Critical review closed** (level 2): the inbox row clears and the held pay releases with a visible delta; reduced motion: static release; sound: one clean tick, opt-in. Levels follow `juice.ts:8-12`.

## Open questions

- How many workers before the roster needs a portfolio view instead of a table?
- Should the review inbox be first-in-first-out or ranked by risk and money?
- How much personality per worker is useful before it distracts from the management read?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The org chart shows each node's span and refuses a cycle or an unknown manager in plain language.
- [ ] Delegation states, before confirming, whether approval is required and why.
- [ ] An exhausted worker has a visible rest path and the queued task survives it.
- [ ] Payroll shows the due date, withholding and premium before payment, and the receipt reconciles.
- [ ] A failed review withholds pay and links back to the task.
- [ ] Each labour filing shows its due date, status and penalty exposure.
- [ ] The season summary reconciles wages, penalties and completed work to cash and NAV.
- [ ] No raw tool name, JSON or id appears on the People desk; workers, managers and tasks are pickers labelled by name, role and task.
- [ ] Every wage, spend limit, hours and span number is bounded, unit-labelled and defaulted where safe; withheld pay is never folded into a fee.
- [ ] The delegate and payroll dialogs show the deal - approval requirement, span slot, wage, withholding - before Confirm, and each ends in an in-dialog receipt.
- [ ] With the review thread open: axe is clean for serious/critical violations, the org chart and thread are keyboard-complete, and 360 px has no horizontal overflow.
- [ ] A test names the cycle refusal and the approval rule: a loop in the org chart is refused in plain language, and an over-limit task cannot be queued without approval.

## Core dependencies (out of scope)

- Span-of-control limits, the foreman task allowlist, approval rules and delegation quality are engine rules; the UI displays them and never recomputes them.
- Payroll settlement, workers' comp, penalties and filing deadlines are engine/Night truth.
- Morale, resignation risk, injury and scheduling capacity are engine models; the UI shows their bands and results.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
