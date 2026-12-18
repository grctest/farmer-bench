# Large-crew farmer with multiple foremen - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/05-large-crew-multi-foreman-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The People desk is genuinely deep: it publishes a crew hierarchy as a keyboard-navigable ordered list with an accessible label (`src/_astro/src/components/game/people-desk.tsx:517-529`), a span counter on each worker card (`src/_astro/src/components/game/people-desk.tsx:354-356`), delegation policies with a review threshold and auto-verify state (`src/_astro/src/components/game/people-desk.tsx:583-625`), a lane-based review inbox whose `in-review` tasks open a real verify action (`src/_astro/src/components/game/people-desk.tsx:1267-1285`, `src/_astro/src/components/game/people-desk.tsx:1366-1371`), and a certification ledger (`src/_astro/src/game/crew-plan.ts:813-840`). Fatigue bands, onboarding notes, payroll deadlines and holds are published (`src/_astro/src/game/crew-plan.ts:903-906`, `src/_astro/src/components/game/people-desk.tsx:423-439`, `src/_astro/src/components/game/people-desk.tsx:30-34`). What is missing is the *deal before commitment* for hire/promote/delegate/payroll: span slots, wage, approval requirement and qualification are shown on cards but are not restated in a Review step, and there is no cycle-refusal dialog, no withheld-pay receipt line, no compliance calendar with filed/late status and no season conduct summary.

## What the prompt asks for

- Hire a deep crew with published wages, the 10-hand cap, surge pricing and an onboarding ramp before the first wage posts.
- Build the org under the owner and foremen, inside span of control, with the same hierarchy in chart and delegation status.
- Configure specialty, certification, spend limit, autonomy policy, standing duties and PPE with visible effects.
- Delegate to a qualified, rested worker under the right supervisor, knowing before confirm whether approval is needed.
- Review work — verify, answer blockers, clarify, refuse, reinstruct — with a failed review withholding pay.
- Keep payroll and compliance current: pay before deadline, fund comp, file papers, keep penalties at zero.
- Watch morale, fatigue and resignation risk and coach or warn before a hand walks.
- Read the season: did extra hands create capacity, did delegated work settle, and did wages/compliance reconcile to cash and NAV?
- Guided Farm: People desk with Org chart, Roster, Delegation queue, Review inbox, Payroll/compliance and Performance tabs.
- Accessibility: keyboard tree navigation with announced span, word-plus-icon status, tabular money, 360 px tree-list fallback, 44 px rows and an axe-clean review thread.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crew roster with wage / skill / fatigue / morale | yes | yes | no | Worker cards show role, foreman badge, specialty, skill, wage, span, payroll/ramp/night notes (`src/_astro/src/components/game/people-desk.tsx:300-356`, `src/_astro/src/components/game/people-desk.tsx:423-439`). |
| Org chart with span counter | yes | yes | no | `crewHierarchy` rendered as a labelled `<ol>` by level (`src/_astro/src/components/game/people-desk.tsx:517-529`), span on each card (`src/_astro/src/components/game/people-desk.tsx:354-356`). |
| Cycle / unknown-manager refusal | no | no | no | No cycle detection is projected; the generic form would return a tool error. |
| Delegation policies and approval threshold | yes | yes | no | `delegationPolicies` rows show threshold, meaning and auto-verify (`src/_astro/src/components/game/people-desk.tsx:583-625`). |
| Delegation queue lanes | partial | partial | no | `delegationLanes` and `taskQueue` are projected (`src/_astro/src/components/game/people-desk.tsx:20-40`, `src/_astro/src/components/game/people-desk.tsx:1267-1285`); no proposed/queued/running split is named. |
| Review inbox with verdict and pay consequence | partial | partial | no | `in-review` tasks offer a Verify action whose field is prefilled (`src/_astro/src/components/game/people-desk.tsx:1267-1285`, `src/_astro/src/components/game/people-desk.tsx:1366-1371`); withheld pay is not on the receipt. |
| Certifications and specialty gating | yes | yes | no | `certificationLedger` lists workers and certificates (`src/_astro/src/game/crew-plan.ts:813-840`), certifications in entity options (`src/_astro/src/game/entity-options.ts:60-101`). |
| Fatigue / morale / resignation risk | partial | partial | no | Fatigue bands and gaps exist (`src/_astro/src/game/crew-plan.ts:903-906`, `src/_astro/src/game/crew-plan.ts:630-655`); resignation risk is not a projected row. |
| Payroll due date, withholding and premium | partial | partial | no | `payrollBoard`, `payrollDeadline`, `payrollHold` are projected (`src/_astro/src/components/game/people-desk.tsx:30-34`, `src/_astro/src/components/game/people-desk.tsx:423-439`); no single Pay card with a receipt preview. |
| Compliance calendar with filing status | no | no | no | No filing calendar component; labour filings are ordinary tools. |
| Deal before confirm (wage, span, approval) | partial | partial | no | Cards state span and policy (`src/_astro/src/components/game/people-desk.tsx:354-356`, `src/_astro/src/components/game/people-desk.tsx:583-625`), but the shared dialog does not restate them (`src/_astro/src/components/game/action-dialog.tsx:474-524`). |
| In-dialog receipt for verify / payroll | partial | partial | no | Shared receipt stage exists (`src/_astro/src/components/game/action-dialog.tsx:492-506`), but no verdict/withheld/payroll-line projection. |
| AI cockpit delegation view | no | no | partial | Decision trace shows tool calls, humanized labels and rejections (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`, `src/_astro/src/components/game/decision-trace-panel.tsx:122-159`); no supervisor path. |
| 360 px org chart fallback | partial | partial | no | The hierarchy is an ordered list rather than an SVG graph (`src/_astro/src/components/game/people-desk.tsx:517-529`), so it degrades to an indented list naturally; no explicit small-screen test. |

## Gaps

- **No cycle or unknown-manager refusal.** Delegation and report assignment go through schema forms (`src/_astro/src/components/forms/schema-form.tsx`), so an invalid hierarchy arrives as a generic error, never a highlighted cycle with a plain sentence.
- **Approval requirement is not in the Review step.** Policy thresholds are visible on cards (`src/_astro/src/components/game/people-desk.tsx:595-625`), but `ActionDialog` shows fields and a money line (`src/_astro/src/components/game/action-dialog.tsx:474-524`), not "this task exceeds the hand's spend limit".
- **Withheld pay is not on a receipt.** Verification prefill exists (`src/_astro/src/components/game/people-desk.tsx:1281-1285`), but no withheld/released amount is carried into the receipt stage.
- **No compliance calendar.** Filing deadlines and penalty exposure are not projected, so "pay before the deadline, keep penalties at zero" has no surface.
- **No season conduct summary.** `SeasonRecap` is generic (`src/_astro/src/components/game/season-recap.tsx`, `src/_astro/src/game/season-recap.ts`); no reconciliation of wages, penalties and completed work to cash and NAV.
- **No resignation-risk row.** Morale and fatigue gaps are published (`src/_astro/src/game/crew-plan.ts:630-655`), but resignation risk is not.
- **No 10-hand cap or surge-pricing preview.** Hiring is a generic action (`src/_astro/src/game/action-catalog.ts:671-675`) with wage/onboarding shown only when the engine publishes it.
- **AI cockpit has no supervisor path.** `DecisionTracePanel` has no manager or delegation field (`src/_astro/src/components/game/decision-trace-panel.tsx:122-159`).

## Proposed UX

- **People desk tabs** — Org chart, Crew roster, Delegation queue, Review inbox, Payroll & compliance, Performance — reusing the existing hierarchy, cards and lane sections (`src/_astro/src/components/game/people-desk.tsx:517-529`, `src/_astro/src/components/game/people-desk.tsx:300-356`, `src/_astro/src/components/game/people-desk.tsx:1267-1371`). No new desk.
- **Org chart** keeps the labelled ordered list, with `4 of 4 reports` on each node and an `Assign report` action per node. A cycle or unknown manager opens an inline explanation that highlights the loop and keeps the attempted assignment visible.
- **Hire / promote / delegate dialogs** add a Review block restating task, worker qualification and rest, supervisor, approval requirement and why, span slot used, and wage effect — using the shared dialog's preview stage (`src/_astro/src/components/game/action-dialog.tsx:474-524`) rather than a new form.
- **Review inbox**: newest-risk-first lanes with a short thread — what was done, the worker's note, the player's verdict and the pay consequence. A failed review keeps the task visible and withholds pay, with a `Review another` receipt (`src/_astro/src/components/game/action-dialog.tsx:492-506`).
- **Payroll card**: accrued wages, review withholding, comp premium, due date and one Pay action; the receipt reconciles every line to the card (`src/_astro/src/game/crew-plan.ts:30-34` already names the board/deadline/hold helpers).
- **Compliance calendar**: each filing with due date, status and penalty if late, rendered as a table with word-plus-icon status.
- **Performance card**: quality, reliability and review discipline as three separate scores with sample size, never one blended number, reusing the existing worker-readiness fields (`src/_astro/src/game/crew-plan.ts:223-252`).
- **Season summary** reconciles wages, penalties and completed work to cash and NAV; unpublished values read `not available`.
- **AI cockpit strip**: `delegate task → foreman B · approval required (spend) · span 4/4 · rejected code`, linked to trace rows (`src/_astro/src/components/game/decision-trace-panel.tsx:122-159`).

## Data and server needs

- Publish the org hierarchy with a `spanUsed`/`spanLimit` pair and a cycle/validation result for a proposed assignment; the span pair is already on worker cards (`src/_astro/src/components/game/people-desk.tsx:354-356`).
- Publish an approval requirement and reason per delegation candidate, derived from spend limit and autonomy policy (`src/_astro/src/components/game/people-desk.tsx:583-625`).
- Publish withheld pay and released pay on the verification result so the receipt can itemize it.
- Publish a compliance calendar with filing kind, due date, status and penalty exposure, plus a season conduct summary.
- Publish resignation risk as a band with its drivers, alongside fatigue and morale (`src/_astro/src/game/crew-plan.ts:903-906`).
- Keep span limits, foreman allowlists, approval rules, payroll settlement, comp, penalties, morale and resignation models in the engine; the UI reads and labels them.
- Redaction/privacy: wages, certifications and review notes are the farm's private employment data; never surface another operator's crew records.

## Accessibility

- Keyboard path: People desk → org node → worker → delegation/review dialog → confirm, with focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:312-339`); the hierarchy `<ol>` is already labelled (`src/_astro/src/components/game/people-desk.tsx:529`).
- Span, approval, fatigue and morale carry icon plus word (`Blocked`, `Check`, `Not checked` pattern in `src/_astro/src/components/game/sale-gate-banner.tsx:23-38`), never colour alone.
- Money and hours use tabular figures with units; a worker row never mixes hours and dollars in one field (`src/_astro/src/components/game/people-desk.tsx:107-112`).
- Message threads are plain text with sender and day; at 360 px the chart is an indented list with every span counter and manager action preserved.
- Reduced motion removes node animations and count-ups; the OS query is honoured (`src/_astro/src/styles/global.css:216`).
- Every row action ≥44 px, names match visible labels (`Verify task`, not `verify`), and axe is clean with the review thread open.

## Player mental model and learnability

- **Prerequisites:** work takes time and people, people get tired, and a manager can only watch so many reports.
- **Likely misconception:** more hires always mean more output. The org chart must show span, qualification and rest as the real limits, and the queue must show work waiting on a person rather than on a field (`src/_astro/src/components/game/people-desk.tsx:354-356`, `src/_astro/src/components/game/people-desk.tsx:595-625`).
- **First success:** hire the first foreman and watch two hands' tasks flow through them without the owner touching them.
- **Teaching order:** hire → assign a report → delegate one task → review it → pay payroll → file the first paper.
- **Safe practice:** practice mode with a small crew; reassignment is reversible and hiring is always previewed.

## Usability risks

- **A foreman looks idle while hands sit queued** — prevention: the queue names the blocker (qualification, approval, rest, span); recovery: reassign, approve or promote another foreman.
- **Payroll is a surprise** — prevention: accrual and due date visible every day with the withholding line (`src/_astro/src/components/game/people-desk.tsx:423-439`); recovery: the receipt reconciles to the card.
- **A rejected task reads as lost work** — prevention: rejection keeps the task and names the next action; recovery: reinstruct from the thread.
- **Trust risk — a withholding read as a fee** — prevention: label it `review withholding` with the failed task link; recovery: open the task and re-review.
- **The span limit reads as a bug** — prevention: the chart shows `4 of 4` on the node; recovery: promote a foreman or move a report.
- **Disabled-option risk** — a worker who is exhausted or lacks a certificate stays listed, disabled with `Rest first` / `No certificate — tasks needing one are hidden`, and no default is disabled (`src/_astro/src/game/entity-options.ts:60-101`).

## Emotional experience and pacing

- **Before:** responsibility — the player is about to be someone's boss.
- **During:** attention to fit, fairness and fatigue while assigning and reviewing; routine delegation stays at level 1.
- **After:** pride when a team clears a queue the player barely touched; concern when a hand is hurt or a review fails.
- **Peak and ending:** the first fully delegated day is the peak; the season conduct summary is the ending. Remove micromanagement — delegation should feel like the point, not a tax.

## Juice and feedback moments

- **Delegation accepted** (level 1): the task chip travels from the queue to the worker row and settles as `Queued`; reduced motion: static chip; sound: none.
- **Foreman promoted** (level 3): the org chart reflows once and the new span counter appears; reduced motion: instant reflow; sound: one warm chord, opt-in.
- **Payroll settles** (level 2): cash and liability rows settle together and the receipt lists each line; reduced motion: final numbers; sound: soft ledger click, opt-in.
- **Critical review closed** (level 2): the inbox row clears and held pay releases with a visible delta; reduced motion: static release; sound: one clean tick, opt-in.

## Open questions

- How many workers before the roster needs a portfolio view instead of a table, and does span become the new cap?
- Should the review inbox be first-in-first-out or ranked by risk and money — and does risk ranking hide small but important blockers?
- How much personality per worker is useful before it distracts from the management read?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The org chart shows each node's span and refuses a cycle or unknown manager in plain language.
- [ ] Delegation states before confirming whether approval is required and why.
- [ ] An exhausted worker has a visible rest path and the queued task survives it.
- [ ] Payroll shows due date, withholding and premium before payment, and the receipt reconciles.
- [ ] A failed review withholds pay and links back to the task.
- [ ] Each labour filing shows due date, status and penalty exposure.
- [ ] The season summary reconciles wages, penalties and completed work to cash and NAV.
- [ ] No raw tool name, JSON or id appears on the People desk; pickers are labelled by name, role and task.
- [ ] Every wage, spend limit, hours and span number is bounded, unit-labelled and defaulted where safe.
- [ ] Delegate and payroll dialogs show the deal before Confirm and end in an in-dialog receipt.
- [ ] With the review thread open: axe clean, org chart and thread keyboard-complete, 360 px no horizontal overflow.
- [ ] A test names the cycle refusal and the approval rule: a loop is refused in plain language and an over-limit task cannot be queued without approval.

## Core dependencies (out of scope)

- Span-of-control limits, the foreman task allowlist, approval rules and delegation quality are engine rules; the UI displays them and never recomputes them.
- Payroll settlement, workers' comp, penalties and filing deadlines are engine/Night truth.
- Morale, resignation risk, injury and scheduling capacity are engine models; the UI shows their bands and results.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
