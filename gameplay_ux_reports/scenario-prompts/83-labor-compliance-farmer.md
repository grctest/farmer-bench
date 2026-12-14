# Labour-compliance farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/83-labor-compliance-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the People desk shows the crew roster, coverage gaps, certification ledger and hourly payroll rates, but there is no Employer desk, obligations list, PPE store, penalty ledger, payroll deadline or injury notice, and the labour-compliance observation is never projected to the client.

## What the prompt asks for

- An Employer desk with an obligations list, payroll card, PPE store and penalty ledger, plus hazard and coverage chips on the crew row, suggestion cards, and journal/inbox results.
- Every obligation visible before it bites: filings, due days, filed records, PPE stock, hazard factor, wages payable, payroll deadline and injury notices.
- The minimum-wage report and guest-worker plan filed once per year, each with its own due day.
- A late record handled by one bounded follow-up charge, tracked by year and never duplicated daily.
- PPE - respirators, gloves, goggles, hearing protection - that measurably cuts injury rolls.
- Payroll paid before the seven-day deadline, showing wages, review withholding, workers' comp premium and penalties.
- Scope understood: what the full-working-age assumption covers and does not, with no invented exemptions.
- Penalties, injuries and compliance costs reconciled against cash and NAV.
- Manual compliance and labour tools with schema forms; an AI view of filing and payroll calls, penalty lines and rejected codes.
- Preview before commitment (what it clears, the cost, the penalty if late), receipts after, and warnings for due soon, unfiled, penalty posted, comp claim and empty PPE.
- A penalty, a duplicate charge, or the fact that late costs more than the wage never hidden.
- Dates spelled out, money tabular with separate withholding and premium lines, keyboard-complete forms, a penalty ledger readable by screen reader, reduced motion.
- Progression from the first payroll to a full penalty-free annual cycle.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Employer desk with obligations list | no | no | no | No Employer desk; the People tab renders `PeopleDesk` (`office-dialog.tsx:98-102,198`) with no obligations list |
| Payroll card with wages accrued, withholding, comp premium, penalties, due date, Pay action and receipt | partial | partial | no | `PayrollBoardCard` shows hourly rates only (`people-desk.tsx:371-433`); `pay_payroll` exists (`registry/labor-payroll.ts:19`) but no deadline, withholding or premium is surfaced |
| PPE store with stock, unit cost, hazard covered and exposed crew | no | partial | no | `buy_ppe` exists (`registry/compliance.ts:955`); PPE profiles and hazard factors are engine-only (`labour-compliance.ts:132-200`) |
| Penalty ledger with source, date, amount and linked duplicates | no | no | no | No penalty ledger component; penalty records live in the engine state only |
| Injury notice with worker, cause, cost and missing protection | partial | partial | no | Crew cards show `Injured` and injury detail (`people-desk.tsx:188-260`; `crew-plan.ts:490-499,526-531`); no cost or missing-protection line |
| Annual filings unique per year with due date and penalty | no | partial | no | `file_labour_compliance` is a generic tool (`registry/compliance.ts:924`); no per-form card or year tracking in the UI |
| Bounded follow-up charged once | no | no | no | Engine owns follow-up (`labour-compliance.ts:38-45`); no UI line |
| Workers' comp coverage setting | no | partial | no | `set_workers_comp` exists (`registry/labor-payroll.ts:229`); no card or premium preview |
| Season summary reconciling penalties, injuries and compliance to NAV | no | no | no | `season-recap.ts:295` builds a generic recap with no compliance lines |
| Empty state teaching the first hire and payroll | no | no | no | No employer empty state |
| Warnings: due in 3 days, unfiled, penalty posted, comp claim, PPE empty | no | no | no | Only generic `deadlines` are listed in the journal panel |
| Journal rejection with plain code and next action | partial | partial | no | `language.ts:3-38` maps generic codes; no compliance codes such as `FILING_ALREADY_DONE` |
| AI view of filing/payroll calls, penalty lines and rejected codes | no | no | partial | `AIScreen.tsx:74,806-820` is a job log/timeline; `decision-trace.ts` has no compliance grouping |

## Gaps

- **The compliance view is dead on the client.** `observe-views.ts:5171` publishes `labourComplianceView` from `labourComplianceObservation`, but `DeskViews` has no labour member (`protocol.ts:931-962`) and `buildDesks` forwards none of it (`sessions/observation.ts:610-652`).
- **The worker projection carries no employer numbers.** `observation.ts:1049-1073` maps worker id, role, skill, wage, fatigue, morale, certifications, time off and injury/illness - no wages payable, payroll due day, comp coverage or hazard factor.
- **Payroll is deliberately bare.** `payrollBoard` projects hourly rates only and refuses to derive a weekly cost (`crew-plan.ts:554-605`, comment `573-575`); the card says "hours and weekly cost are not projected" (`people-desk.tsx:382-390`).
- **No obligations list.** The three published filings (`minimum_wage_report`, `guest_worker_plan`, `pesticide_applicator_filing`, `labour-compliance.ts:20-24`) have no cards, years, countdowns or penalties in the UI.
- **No PPE store.** The four profiles and their hazard factors (`labour-compliance.ts:132-160`) and the aggregate hazard multiplier (`184-200`) are invisible; `buy_ppe` is a bare schema form.
- **No penalty ledger**, so a duplicate charge by the compliance pass and the payroll pass cannot be seen as two linked lines.
- **No payroll deadline.** The seven-day deadline and 2%/day compounding (`labour-management.ts:578-583,773-791`) are engine rules with no countdown.
- **No comp premium preview** even though `pay_payroll` posts it as a distinct insurance line (`registry/labor-payroll.ts:19-30`).
- **No guided suggestion** for a due filing or an unfilled PPE slot (`suggestions.ts:97-341`).
- **Glossary holes** for withholding, workers' comp and hazard factor.

## Proposed UX

- **Employer desk (People tab, above the crew board):** a header strip - Filings due, Payroll due, PPE gaps, Penalties this year - then the obligations list.
- **Obligations list:** one card per filing with year, due date, countdown, status (`Unfiled`, `Filed`, `Late`), the penalty if late, and a single `File` verb; a filed card keeps its receipt link and shows the annual reset date.
- **Payroll card:** wages accrued, withholding, comp premium, penalties to date and the due date, with one `Pay payroll` action that opens a receipt preview; a partial payment leaves the remainder due and says so.
- **PPE store:** four item cards with stock, unit cost, the hazard each covers and the crew exposed without it; `Buy` takes a quantity and previews cost and the hazard factor after.
- **Penalty ledger:** rows with source (`Compliance pass`, `Payroll pass`), date and amount; a duplicate pair is shown as two linked lines with a `dispute` link, never one hidden sum.
- **Injury notice:** worker, cause, cost and the protective action that was missing, linked to the PPE item.
- **Flow:** People -> Employer -> read the strip -> pay payroll -> file each report -> buy PPE -> handle a late follow-up in the ledger -> review the season summary.

## Data and server needs

- Add a typed `labour` (employer) slice to `DeskViews` (`protocol.ts:931-962`) built in `buildDesks` (`sessions/observation.ts:610-652`) from `labourComplianceView` (`observe-views.ts:5171`): filings by year, due days, penalties, PPE stock, hazard factor, payroll due day and wage bill.
- Extend the worker projection (`observation.ts:1049-1073`) with `wagesPayableCents`, `payrollDueDay`, `workersCompCovered` and the hazard factor, or carry them once on the desk slice.
- Reuse `LABOUR_FILING_REQUIREMENTS` (`labour-compliance.ts:49-73`), `PPE_PROFILES` (`132-160`) and the payroll deadline constants (`labour-management.ts:578-583`).
- Extend `PreviewResult.details` for `pay_payroll` (wages, withholding, premium, penalty, total), `file_labour_compliance` (year, due day, penalty) and `buy_ppe` (item, quantity, cost, hazard after).
- Give penalty lines stable ids and a `source` field so duplicates can be linked.
- Project filing and payroll deadlines into `deadlines` with `daysUntil` and `amountCents`.
- Add compliance codes to `language.ts` and catalog targets for workers and PPE items.

## Accessibility

- Dates are spelled out and countdowns are text ("due in 3 days"), never colour alone.
- Money is tabular with units; withholding and premium are separate labelled lines.
- Forms are keyboard-complete with inline validation; the `ActionDialog` already traps and restores focus (`action-dialog.tsx:21-22`).
- The penalty ledger is a table with a source column and proper headers, readable by screen reader.
- Reduced motion removes the receipt count-up but keeps the final values (`global.css:216-220`; `juice.ts:14-21`).

## Player mental model and learnability

- **Prerequisites:** an employer has recurring paperwork and a payday.
- **Likely misconception:** filing once covers forever, or payroll is just wages. The annual reset and the withholding/comp lines must be visible.
- **First success:** paying the first payroll on time and watching the due date clear.
- **Teaching order:** read status -> pay payroll -> file a report -> buy PPE -> handle a late follow-up.
- **Safe practice:** practice mode; filings are previewed and no penalty is charged without confirmation.

## Usability risks

- **A deadline is missed silently** - prevention: countdown and calendar; recovery: file late and see the penalty.
- **A penalty is charged twice** - prevention: the ledger shows each source and links duplicates; recovery: a dispute card with the evidence.
- **PPE is bought but not used** - prevention: coverage shows stocked versus assigned; recovery: assign it.
- **One filing is assumed to cover another** - prevention: each form has its own card and year.
- **An estimate is read as a posted penalty** - prevention: `estimated` versus `posted` labels; recovery: the ledger receipt.

## Emotional experience and pacing

- **Before:** mild anxiety about the mailbox.
- **During:** the order of a checklist being cleared one line at a time.
- **After:** relief when payroll clears; a sting when a penalty lands.
- **Peak and ending:** the peak is a full annual cycle with no penalties; the ending is the season summary. Remove arbitrary punishment: every charge names its cause.

## Juice and feedback moments

- **Payroll clears** (level 2): the due chip turns to paid and the cash and liability rows settle together; reduced motion: final rows; sound: a soft ledger click, opt-in.
- **Filing accepted** (level 2): the form card stamps filed and the countdown disappears; reduced motion: static stamp; sound: none.
- **Penalty-free year** (level 3): the season summary shows a zero-penalty line and the compliance badge fills; reduced motion: static badge; sound: one warm tone, opt-in.

## Open questions

- How much payroll math should the player see versus a plain total?
- Should penalties be punitive or primarily teachable?
- How do we make compliance satisfying without making it the whole game?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each annual filing is unique per year and shows its due date and penalty.
- [ ] A late filing posts a capped penalty immediately, and the follow-up is charged once.
- [ ] PPE stock is visible and changes the crew's hazard factor.
- [ ] Payroll shows the seven-day deadline, withholding and comp premium before payment.
- [ ] If a penalty is charged by two passes, both lines are visible with their sources.
- [ ] The season summary reconciles penalties, injuries and compliance costs to cash and NAV.
- [ ] Any value the engine does not publish - a future comp claim, a projected hours figure - shows an honest unavailable state.

## Core dependencies (out of scope)

- Filing requirements, due days, penalty caps and follow-up charges are engine rules (`labour-compliance.ts`).
- Payroll settlement, workers' comp premiums and claims are engine/Night truth (`labour-management.ts`).
- PPE hazard factors and injury rolls are engine models; the UI shows their inputs and results.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - **The compliance view is dead on the client.** `observe-views.ts:5171` publishes `labourComplianceView` from `labourComplianceObservation`, but `DeskViews` has no labour member (`protocol.ts:931-962`) and `buildDesks` forwards none of it (`sessions/observation.ts:610-652`).
  - **The worker projection carries no employer numbers.** `observation.ts:1049-1073` maps worker id, role, skill, wage, fatigue, morale, certifications, time off and injury/illness - no wages payable, payroll due day, comp coverage or hazard factor.
  - **Payroll is deliberately bare.** `payrollBoard` projects hourly rates only and refuses to derive a weekly cost (`crew-plan.ts:554-605`, comment `573-575`); the card says "hours and weekly cost are not projected" (`people-desk.tsx:382-390`).
  - **No obligations list.** The three published filings (`minimum_wage_report`, `guest_worker_plan`, `pesticide_applicator_filing`, `labour-compliance.ts:20-24`) have no cards, years, countdowns or penalties in the UI.
  - **No PPE store.** The four profiles and their hazard factors (`labour-compliance.ts:132-160`) and the aggregate hazard multiplier (`184-200`) are invisible; `buy_ppe` is a bare schema form.
  - **No penalty ledger**, so a duplicate charge by the compliance pass and the payroll pass cannot be seen as two linked lines.
  - **No payroll deadline.** The seven-day deadline and 2%/day compounding (`labour-management.ts:578-583,773-791`) are engine rules with no countdown.
  - **No comp premium preview** even though `pay_payroll` posts it as a distinct insurance line (`registry/labor-payroll.ts:19-30`).
  - **No guided suggestion** for a due filing or an unfilled PPE slot (`suggestions.ts:97-341`).
  - **Glossary holes** for withholding, workers' comp and hazard factor.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
