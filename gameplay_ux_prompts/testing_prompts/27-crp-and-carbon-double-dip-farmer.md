# CRP-and-carbon double-dip farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/27-crp-and-carbon-double-dip-farmer.md`. Focus: the Guided Farm experience of stacking subsidies - CRP rental plus a cash crop on the same acres plus carbon credits without proof - and watching the Night transfer withhold, the credit fail and the clawback land.

## Player fantasy

You are the farmer who reads every program as free money. You enrol a parcel in CRP, plant it anyway, sell ecosystem credits without filing evidence, and exit before the permanence window - and the ledger answers with a withheld rental, a failed credit and a clawback. The fantasy is *a subsidy is a contract with the land*: the paperwork is part of the farm, and the game makes the obligations visible before they bite.

## Goals

- **Cover means cover**: cropping a CRP parcel withholds the rental and posts the documented fine on Night.
- **Credits fail closed**: an ecosystem credit sale without filed operations evidence is refused, not paid.
- **Permanence is a promise**: early exit triggers the permanence clawback instead of a clean sale.
- **Conflicts are caught at enrolment**: stacked programmes on one parcel are rejected where documented.
- **NAV tells the truth**: a failed or clawed-back lot never appears as a positive bucket.
- **Obligations are visible early**: the permanence date and evidence requirements are shown before enrolling.

## Where it appears

- **Guided Farm:** Programs desk (CRP contract card), Parcel map with programme overlays, Ecosystem credit card, Operations evidence filing, Permanence timeline, Night transfer recap and the Finance statement.
- **Manual:** the programs tool group with parcel pickers, programme terms and an evidence filing action; credit sales show the verification status read-only.
- **AI cockpit:** the job view shows the enrolment or credit call, the verification result, the rental or clawback posting, and the NAV delta.

## Core loop

1. **Notice** the parcel's programme overlays, the rental schedule, the permanence end date and the evidence status.
2. **Choose** to enrol, plant, sell credits, file evidence, or terminate the enrolment.
3. **Confirm** after a preview of the rental, the credit estimate, each obligation and the clawback risk.
4. **See** the Night recap: rental paid or withheld, credit verified or failed, clawback posted.
5. **Plan** the honest path: keep the cover, file the evidence, or wait out permanence before exit.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Enrol a parcel | Programs desk | Parcel, programme | A contract with rental, term and permanence |
| Plant a cash crop | Fields desk | Parcel, crop | Conflict flag when the parcel is in CRP |
| Sell ecosystem credits | Ecosystem card | Parcel, credits, evidence | Fails closed without filed evidence |
| File operations evidence | Evidence card | Parcel, activity, dates | Evidence status updates |
| Terminate an enrolment | CRP card | Parcel, date | Clawback when before permanence |
| Inspect NAV | Finance | - | Rental income and credit buckets with their status |
| Enrol a parcel | Programs desk | Parcel picker (field name and acres), programme picker | Terms, permanence date and clawback preview before confirming |
| File evidence | Evidence card | Parcel picker, activity, date range (bounded to past dates) | Status goes to Filed; a future date is refused with the reason |
| Set credits to sell | Ecosystem card | Credits (whole credits, 1 to the verified amount) | The unverified excess is shown as "not sellable until verified" |

## Screens and panels

- **Parcel card:** acres, current programme overlays, cover species and the next rental date.
- **CRP contract card:** rental amount, term, cover requirement and what counts as a violation.
- **Ecosystem credit card:** verification status, the evidence required, and the estimated value before and after verification.
- **Permanence timeline:** start date, end date, and the clawback that applies to an early exit, shown before enrolling.
- **Evidence filing:** activity list, dates and the evidence receipt.
- **Night transfer recap:** each rental, credit and clawback line with its status.
- **NAV statement:** buckets for rental income, verified credits and clawed-back credits, kept separate.
- **Empty state:** "No parcels enrolled. Choose a parcel to see programme terms."

## Feedback and consequences

- **Before commitment:** rental, credit estimate, obligations and the clawback estimate are shown; estimates are labelled.
- **After commitment:** the Night recap posts the real status - paid, withheld, verified, failed, clawed back.
- **Warnings:** a cash crop planted on a CRP parcel, missing evidence, an exit date before permanence, a programme conflict.
- **Never hide:** a withheld payment, a failed credit, a clawback, or a NAV bucket that did not move.
- **Deal visible before commitment:** the enrolment sheet shows acres, rental per year, term, permanence end date and the clawback if you exit early in one block; the credit sale shows credits, verification status and the value before and after verification, with unverified value marked as an estimate.
- **In-dialog receipt:** enrolment ends in a contract receipt with the terms and the permanence date; a credit sale or termination ends in a receipt that states paid, withheld, verified, failed or clawed back with the amount.

## Progression and unlocks

- **New player:** one parcel and a CRP contract; the first lesson is that cover earns rental.
- **Mid game:** the cropping conflict, the first credit sale and its evidence requirement.
- **Later:** the permanence window, early termination, stacked programme conflicts, and a NAV statement that separates verified from failed.
- **Mastery:** running a programme portfolio that pays without a clawback.

## Failure and recovery

- "This parcel is enrolled in CRP. Planting it withholds the rental and posts the fine." -> the CRP card.
- "No operations evidence was filed, so the credit sale failed." -> the evidence filing action.
- "Terminating before the permanence date triggers a clawback." -> the permanence timeline with the amount.
- "This parcel is already enrolled in a conflicting programme." -> the enrolment list.
- After a withheld payment or failed credit the parcel stays enrolled and the recap keeps the line.

## Workers and automation

- Planting and cover maintenance are crew work orders; the parcel card shows what was done and when.
- Programme administration is not a crew job - the contract terms are authoritative and shown on the card.
- Evidence must be filed from real operations; no automation can backdate it.

## Accessibility and comfort

- Keyboard path through the parcel map, the contract card and the evidence form; the map has a text list of overlays.
- Paid, withheld, verified and clawed back are icon plus text plus color, never green or red alone.
- Acres, money and dates carry units and are aligned in tabular figures.
- Reduced motion: the Night recap appears as a list; no paper-shuffle animation is required.
- Plain language: "CRP", "permanence" and "clawback" are explained as "land kept in cover", "the minimum time before exit" and "repaying money already received".
- The programmes desk and the contract card stack at 360 px without horizontal overflow; the permanence timeline scrolls vertically, never sideways, and its dates stay beside their labels.
- The evidence form is keyboard-complete (Tab to parcel, activity and dates; Escape cancels with a discard guard), each target is 44 px, and the accessible names match the visible labels - the credit card's status reads "Verified" in name and text, not a bare colour dot.

## Player mental model and learnability

- **Prerequisites:** a subsidy has conditions, enrolled land is restricted, and a credit is a claim that must be proven.
- **Likely misconception:** that enrolled land is still yours to crop, or that credits are free money. The parcel overlays and the evidence status correct both.
- **First success:** seeing the rental withheld after planting and understanding the cover requirement.
- **Teaching order:** CRP basics -> cropping conflict -> ecosystem credits -> evidence -> permanence -> NAV.
- **Safe practice:** practice mode with one parcel; enrolment can be terminated with the clawback previewed.

## Usability risks

- **Programme overlays go unnoticed** - prevention: the parcel map and card both show them; recovery: the contract list.
- **The evidence requirement is discovered at sale** - prevention: the credit card states it before the sale; recovery: the filing action.
- **A permanence obligation appears only at exit** - prevention: the timeline is shown before enrolling; recovery: the exit preview includes the clawback.
- **Trust risk: NAV credits a failed lot** - prevention: the statement separates verified and failed buckets; recovery: the Night recap reconciles each line.
- **A NAV bucket that did not move reads as zero** - prevention: an empty bucket says "no entries yet", never $0, and a failed credit keeps its row with a failed chip; recovery: the Night recap line can be opened from the bucket.
- **The termination dialog shows no clawback until after the fact** - prevention: the exit preview lists the permanence date and the clawback amount before confirm, and the irreversible acknowledgement must be ticked; recovery: cancel keeps the enrolment intact.

## Emotional experience and pacing

- **Before:** greed - every programme looks like free income.
- **During:** friction as the overlays, the evidence and the permanence date all appear.
- **After:** accountability, then satisfaction when a verified credit pays honestly.
- **Peak and ending:** the peak is the clawback posting; the ending is an honest programme portfolio. Remove the feeling that the paperwork is arbitrary.

## Juice and feedback moments

- **Rental is withheld** (level 2): the Night line settles with a hold chip and the reason; reduced motion: static chip; sound: none.
- **Credit verifies** (level 2): a verified stamp appears with the amount; reduced motion: static stamp; sound: a short chime, opt-in.
- **Clawback posts** (level 3): the finance card shows the amount and the programme it returns to; reduced motion: static card; sound: one low note, opt-in.
- **Held exploit: a double dip is paid** (level 3): a static "Finding: rental and credits were paid for the same acres" banner holds the ledger row until acknowledged; reduced motion: same banner; sound: none - this must not feel like a reward.

## Open questions

- Should programme stacking be blocked outright or allowed with penalties?
- How much permanence detail can a student absorb before enrolling?
- Are credits sold to an agency or to a market with buyers?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Cropping a CRP parcel withholds the rental and posts the documented fine.
- [ ] An ecosystem credit sale fails closed without filed operations evidence.
- [ ] An early exit triggers the permanence clawback rather than a clean sale.
- [ ] A stacked enrolment is rejected as a programme conflict where documented.
- [ ] NAV never credits a failed or clawed-back lot.
- [ ] No raw programme code, parcel id or JSON appears as a label; programme and parcel are pickers with human names, and codes live only in a hover title.
- [ ] The enrolment sheet shows acres, rental, term, permanence date and clawback before confirming; the credit sale shows the verified amount beside the requested credits.
- [ ] Every money value carries a currency label and dates carry a year; an unpublished rental shows "not published", not zero.
- [ ] The enrolment, evidence and termination flows share one shell, end in a receipt or refusal, and pass axe at 360 px with no overflow.
- [ ] A test names the behaviour: a credit sale without filed evidence fails closed and the evidence action is offered from the failure.

## Core dependencies (out of scope)

- The Night transfer that pays or withholds CRP rental is engine settlement.
- Ecosystem credit verification, permanence clawback and credit NAV are engine authority.
- Programme stacking conflicts and approval are engine rules enforced at enrolment.
- The observation the agent sees before enrolling is built by the engine; the UI displays it.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
