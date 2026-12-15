# EQIP cost-share - gameplay UX prompt

> Adapted from `prompts/plan-prompt/program-08-eqip-cost-share.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"The government will pay half of my conservation project - if I do it in the right order." The player plans a real improvement (nutrient management, habitat, irrigation efficiency), gets it preapproved, does the work, and receives the cost-share. The lesson is procedural fairness: approval comes before the work, and the money that arrives matches the money that was promised.

## Goals

- Make the preapproval gate unmistakable: the player must be approved before starting the practice, and a retroactive application is refused with a specific reason.
- Show the deal clearly: estimated practice cost, the published cost-share percentage, the program's share and the player's share.
- Derive the payment from actual practice cost and the published rate - never from an amount the player typed.
- Enforce the CRP stacking conflict: the same acreage cannot be in CRP and claim EQIP for the same practice year.
- Post one payment after the documented lag and make the receipt provably match the promise.
- Turn conservation work into a story about the farm's long-term condition, not a paperwork grind.

## Where it appears

- **Guided Farm:** a Conservation card in the plan queue when a practice is available; a three-step ribbon "Preapprove → Do the work → Get paid"; a practice picker with estimated shares; a status tracker.
- **Manual:** Records → Programs → EQIP; practice planner; preapproval application; completion evidence; payment history; More Tools entries for status and filing.
- **AI cockpit:** the trace shows the model requesting preapproval, waiting for it, doing the practice, filing completion, and receiving the payment - or being rejected for doing the work first.

## Core loop

1. **Notice** - the Conservation card lists eligible practices with estimated total cost and "you pay / program pays".
2. **Plan** - pick a practice and a field; the planner shows the cost basis, the share split, and whether any gate blocks it (field state, CRP conflict, prior claim).
3. **Preapprove** - submit the application before work begins. Status starts "pending preapproval".
4. **Do the work** - once approved, the practice becomes a work order (or a recorded practice) in the normal field operations.
5. **Prove completion** - file the completion evidence; the checklist says exactly what is required.
6. **Get paid** - after the documented lag, the cost-share posts; the receipt reconciles promised vs paid.
7. **See the benefit** - the field's conservation condition and the practice history show what changed on the farm.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse practices | EQIP page | None | Practice list with estimated costs and shares |
| Estimate a project | Practice planner | Practice, field, acres | Total cost, program share, player share |
| Request preapproval | Planner → Apply | Practice, field, documents | Pending application with a reference |
| Check preapproval | Status tracker | None | Pending / approved / rejected with reason |
| Start practice | Approved application | Work order | Practice work recorded after approval |
| File completion | Application detail | Completion evidence | Payment scheduled after the lag |
| View payment | Receipt | None | Program share, player cost, promise vs paid |
| View history | EQIP page | None | Past applications and payments |

- The practice planner uses a practice select and a field picker (eligible fields grouped with reasons), a bounded whole-acre field defaulted to the eligible acres with unit chip "acres", and read-only cost lines that add up to the published cost basis; the split is shown as "Program $X / You $Y" text beside the bar, and nothing about the share is editable.

## Screens and panels

- **EQIP card:** practices, share percentage, my applications, next deadline, and the three-step ribbon.
- **Practice planner:** practice description, field picker, acres, cost breakdown (materials, machine, labour as published), a split bar "Program $X / You $Y", and eligibility checks with pass/fail chips.
- **Application detail:** status, reference, field, practice, cost basis, share, approval date, work-order link, completion checklist, payment due day.
- **Status tracker:** preapproval → approved → work complete → payment due → paid, with dates and any rejection reason.
- **Payment receipt:** the promised share, the settled share, a reconciliation line (match / difference explained), and the ledger entry.
- **CRP conflict notice:** which parcels are in CRP and for which year, with the option to pick another field.

## Feedback and consequences

- **Before applying:** the estimated split, the practice's eligibility chips, the CRP check, and a warning "Do not start the work before approval".
- **After applying:** a pending chip, a reference, and the expected decision date.
- **After approval:** the work order appears with "Approved - you may start".
- **After completion:** the payment date and amount preview.
- **On payment:** the receipt plus a NAV delta; if the paid share differs from the promised share, a visible discrepancy card explains why - never a silent difference.
- **Warnings:** practice already done, CRP conflict, missing document, noncompliance, invalid application, duplicate claim on the same practice acre.
- **The deal before the trigger:** the preapproval review repeats the practice, field, acres, cost basis, program share, your share, eligibility chips and the "do not start before approval" warning in one block before submit, with the shares labelled "estimated until the practice is complete".
- **In-dialog receipt:** applying ends in a receipt stage with the reference, the pending status and the expected decision date ("View tracker" / "Done"); the payment receipt keeps promised vs settled with the reconciliation line until dismissed.

## Progression and unlocks

- Appears once the player owns or leases a field and a conservation practice is available.
- First task: get preapproval for one small practice.
- Later layers: larger practices, multi-year projects, balancing EQIP against CRP for the same ground, and reading how conservation condition affects other programs.
- Complexity grows through practice choices and stacking, not hidden forms.

## Failure and recovery

- **Work done before approval:** "This practice was started before preapproval. EQIP cannot pay for work already done." with what can be done with the remaining eligible portion, if any.
- **CRP conflict:** "This acreage is enrolled in CRP for the same practice year. Choose different ground or a different practice."
- **Missing document:** the document row names it and where to get it.
- **Conservation noncompliance:** explain which condition failed, what restores eligibility, and the review date.
- **Invalid application:** point to the field that is wrong.
- **Duplicate claim:** link to the existing application.
- **Payment discrepancy:** a named card with promised, paid and the reason, plus a "report" affordance.
- Every rejection is specific and leaves the farm state untouched.

## Workers and automation

- Approved practices become work orders; the crew panel shows labour and machine needs, and the plan queue shows them beside other chores.
- Completion evidence may require a contractor or specialist; the checklist links to them.
- The plan queue can stage "apply → wait for approval → start work → file completion".
- In the AI cockpit, the model's preapproval and completion calls are shown in order; a start-before-approval attempt is visibly rejected.

## Accessibility and comfort

- The split bar has a text equivalent ("Program pays $2,000, you pay $2,000").
- Status chips are text + icon + colour.
- Costs and shares use tabular figures with units.
- The tracker is a text list with dates.
- Forms group fields and attach errors to them.
- Reduced motion disables ribbon transitions; step text remains.
- The three-step ribbon is a text list first (Preapprove → Do the work → Get paid, with the current step marked), the planner walks practice -> field -> acres -> Apply, and Escape closes with a discard guard and focus returned to the Conservation card.
- At 360 px the split bar, ribbon and application detail stack with no horizontal overflow, rows and chips are 44 px, and axe is clean on the EQIP page, planner and receipt; visible labels and accessible names match ("Request preapproval", "File completion").

## Player mental model and learnability

- **Prerequisites:** the student knows a practice has a cost and that a program can share it.
- **Likely misconception:** do the work first, get reimbursed. The three-step ribbon and the planner warning must say preapproval comes first.
- **First success:** estimate a small practice, read the split "Program $X / You $Y", and receive a preapproval with a reference.
- **Teaching order:** estimate, preapprove, do the work, prove completion, get paid, then reconcile the receipt.
- **Safe practice:** the practice planner is non-committal and the first practice is small, so sizing mistakes cost nothing.

## Usability risks

- **Starting work before approval** - prevention: the work order only enables after approval; recovery: the refusal explains that work already done cannot be paid and what eligible remainder exists.
- **Claiming EQIP on CRP ground** - prevention: an eligibility chip in the planner; recovery: choose different ground or a different practice, with the CRP parcels shown.
- **Trusting the promised share as the paid share** - prevention: the receipt reconciles promised versus settled; recovery: a discrepancy card gives the reason and a report affordance.
- **Losing the application state** - prevention: the status tracker persists across visits; recovery: the history list reopens any application.
- **Starting the practice with the work-order button greyed out and no reason** - prevention: the disabled work order carries "waiting on preapproval" or the rejection reason and its date; recovery: the tracker links to the pending application.
- **An estimated share read as the paid share, or a missing cost read as $0** - prevention: shares are labelled "estimated" and an unpublished cost line says "not published", never $0; recovery: the receipt reconciles promise and payment with the discrepancy card.

## Emotional experience and pacing

- **Before:** optimism - "the government pays half".
- **During:** procedure with mild impatience while preapproval is pending.
- **After:** satisfaction if the receipt matches; trust if a difference is explained.
- **Peak and ending:** the receipt matching the promise is the peak; the field's practice history is the ending. Remove any bait-and-switch suspicion.

## Juice and feedback moments

- **Preapproval granted** (level 2): the ribbon advances to "Approved - you may start" and the work order appears; reduced motion: instant; sound: stamp, opt-in.
- **Cost-share paid** (level 3): the receipt reconciles promised and paid lines; reduced motion: final values; sound: cash, opt-in.
- **Payment discrepancy** (level 1): a calm card, not an alarm, with promised, paid and the reason; reduced motion: same; sound: none.

## Open questions

- After the first practice, does the preapproval gate feel like fairness or like friction?
- Should the split be led by dollars or by percentage?
- How much payment lag teaches patience without boring the player?

## Acceptance criteria

- [ ] A student can pick a practice, see the share split and request preapproval without reading JSON or a tool name.
- [ ] Starting the practice before approval is blocked with a clear explanation.
- [ ] The CRP stacking conflict is surfaced and blocked.
- [ ] The payment is derived from practice cost and published share, not from a typed amount.
- [ ] The receipt reconciles promised and paid cost-share, and any difference is explained, not hidden.
- [ ] One payment posts after the lag and survives the year boundary and NAV.
- [ ] The application, work and payment history remain inspectable.
- [ ] No raw tool name, JSON or field id appears on the EQIP surface; the split reads as dollars and a percentage in words.
- [ ] The review step shows practice, field, acres, cost basis, both shares, eligibility chips and the approval-first warning before submit.
- [ ] Applying and payment each end in a receipt stage with a next step, in one shell with the planner, tracker and receipt.
- [ ] The work order is never disabled without a visible reason; an unpublished cost reads "not published", never $0.
- [ ] At 360 px the EQIP page and planner have no horizontal overflow, targets are 44 px, axe is clean, and a test names the start-before-approval rejection.

## Core dependencies (out of scope)

- Cost-share math, practice cost basis, payment lag, eligibility checks, calibration bands and posting are engine-owned. The UI presents the split and reconciles the result.
- CRP enrollment state belongs to the CRP program; the UI reads it for the conflict check.
- Field conservation condition is derived by the environmental systems; the UI displays it.
