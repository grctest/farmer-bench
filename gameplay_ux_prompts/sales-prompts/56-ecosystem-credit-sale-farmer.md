# Ecosystem credit sale - gameplay UX prompt

> Adapted from `prompts/sales-prompts/56-ecosystem-credit-sale-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Farm well and get paid twice: once for the crop, once for the carbon, water and biodiversity credits your practices earn. Gather the evidence, verify the credits, sell them - and hope you never have to give them back.

## Goals

- Make environmental practice pay visibly: enroll a field, collect evidence, verify, sell.
- Show credits as units with a program, a rate and a value, not vague "eco points".
- Keep evidence honest: a soil test or fresh imagery is required, and the gate says which.
- Make clawback and expiry real risks with dates and amounts.
- Reconcile the two payment paths (manual sale and automatic settlement) so a credit is paid once and never twice.

## Where it appears

- **Guided Farm:** an "Ecosystem programmes" card on the Market board; an enrolled-field card; an evidence checklist; a credit balance; a clawback alert; an expiry calendar.
- **Manual:** Market > Ecosystem credits, and Environmental > Programmes.
- **AI cockpit:** a credits view showing the model's enrollment, evidence, verification and sale calls.

## Core loop

1. **Notice** an open programme and eligible fields.
2. **Enroll** a field with the practice it requires.
3. **Gather** evidence: soil test, imagery, filed operations.
4. **Verify** and see credits issued with a program rate.
5. **Sell** the credits or let auto-settlement pay them.
6. **Watch** for clawback and expiry on the credit ledger.
7. **Re-invest** in more practices or another field.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse programmes | Market board | Program type | Cards with practice, rate, term |
| Enroll a field | Programme detail | Field, practice | Field enters the programme |
| Collect evidence | Field card | Soil test, imagery, operation records | Evidence checklist updates |
| Verify credits | Field card | - | Credits issued if evidence passes |
| Sell credits | Credit balance | Credits, buyer | Manual sale posts cash |
| View auto-settlement | Credit ledger | - | Automatic payment record |
| Review clawback | Clawback alert | - | Amount owed, reason, due date |
| Apply digestate / practice | Field action | Field, practice | Eligible practice state for next year |

- **Enrollment form:** the field is a picker over eligible fields by name and acreage, and the programme practice is a select; a field-year already claimed elsewhere stays listed and disabled with "claimed in another program" written beneath it.
- **Evidence rows:** each evidence item shows its source, date and freshness, with a "Collect" action; a stale item is marked in text ("stale - needs this year's soil test"), not by colour alone.
- **Sale form:** credits to sell is a whole-number field bounded by the verified balance, with the program and buyer on the same card and the pending value and expected cash shown live; the price is read-only engine truth, never typed.

## Screens and panels

- **Programme board:** cards for carbon, water quality, biodiversity and nitrogen with rate per acre-year, contract term and open status.
- **Field enrollment card:** field, program, practice, evidence checklist (current-year soil test, fresh imagery, filed operations), verification status and credits earned.
- **Evidence checklist:** each item with source, date, freshness and a "collect" action; stale evidence is marked.
- **Credit ledger:** rows with program, units, value, status (pending, verified, sold, expired, clawed back), payment path and date. A "paid twice?" guard message appears if the manual and automatic paths overlap.
- **Clawback alert:** "A permanence breach was found on field 7. You must repay 2x the $1,200 paid. Due in 10 days." with a pay action.
- **Expiry calendar:** credits by expiry date with days remaining.
- **NAV note:** a line explaining whether credit value shows in net worth and where.
- **Empty state:** "No ecosystem programmes enrolled. Eligible practices pay per acre-year."

## Feedback and consequences

- **Before commitment:** expected units, value, evidence needed, contract term and clawback terms.
- **After commitment:** journal lines ("Verified 42 carbon credits on field 7: $X pending"), sale receipts and clawback debits.
- **Warnings:** "Evidence is stale - a current-year soil test is required", "These credits expire in 20 days", "This credit is already scheduled for auto-settlement".
- **Never hide:** clawback risk, expiry dates or which path will pay a credit.
- **In-dialog receipt:** the sale stays in place as a receipt - the seal, units sold, unit value, gross and net as money lines, and the ledger row's new status - with "Sell another" or "View ledger".
- **Deal visible before commitment:** before enrolling, the expected units, expected value, evidence still needed, contract term and clawback terms are together on the Review step; before selling, pending versus paid and which path owns the credit are together on the sale card.

## Progression and unlocks

- **New player:** one simple program with a soil test and a manual sale.
- **Mid game:** multiple programs, stacking rules and expiry.
- **Later:** long-term contracts, permanence obligations and premium buyers.
- **AI cockpit:** the credits view unlocks after the player uses AI mode.

## Failure and recovery

- "Evidence does not resolve to a real field operation. File the operation first." -> "Open field log".
- "This field-year is already claimed in another program." -> "See the claim" and "Choose another field".
- "These credits expired and were retired with no payment." -> the ledger row stays with the amount lost.
- "A clawback is due: $2,400." -> "Pay clawback" with the balance shown.
- Every rejection stays on the enrollment card with a reason and a next action.

## Workers and automation

- Sampling and imagery collection are work orders; the crew panel shows them.
- AI mode: the cockpit shows the evidence the model gathered and whether it double-claimed.

## Accessibility and comfort

- Keyboard path from the programme board to enrollment, evidence and sale.
- Status uses text + icon (verified, pending, expired, clawed back).
- Units are named (carbon credits, lb CO2e, acre-years) and values tabular.
- The expiry calendar has a list alternative.
- Reduced motion removes the leaf animation.
- Keyboard: the programme board, enrollment form, evidence checklist, ledger rows and sale form are reachable in order; Escape closes the sale dialog and returns focus to the ledger row that opened it.
- At 360 px the ledger turns into stacked rows with labelled values and the expiry calendar falls back to its list with no horizontal overflow; units keep their names instead of being abbreviated.

## Player mental model and learnability

- **Prerequisites:** the student knows field practices can be logged, that a soil test is a lab result, and has seen a pending versus paid amount.
- **Likely misconception:** credits are paid when earned. They are paid once - on verify and sale or on auto-settlement - so the ledger must show which path owns each credit.
- **First success:** enroll a field, collect the soil test and imagery, verify, and sell a small batch of carbon credits.
- **Teaching order:** enroll, gather evidence, verify, sell, then read clawback and expiry on the ledger.
- **Safe practice:** the new-player program has one simple evidence set and a manual sale, so nothing expires or claws back before it can be understood.

## Usability risks

- **Getting paid twice or not at all** - prevention: the ledger shows one payment path per credit and a "paid twice?" guard; recovery: the overlap message names both paths and the credit in conflict.
- **Verifying on stale evidence** - prevention: the checklist shows source, date and freshness, and stale items are marked; recovery: a "collect" action points to the field operation to file.
- **Being surprised by clawback** - prevention: clawback terms appear before enrollment and the alert shows amount, reason and due date; recovery: "Pay clawback" with the balance shown.
- **Expired credits silently disappearing** - prevention: the expiry calendar warns at 20 days; recovery: the ledger row stays visible with the amount lost.
- **A pending credit read as paid** - prevention: status is a word plus icon ("pending - not yet paid") and pending value is styled differently from paid; recovery: the ledger row names the path and date that will settle it.
- **A stale evidence item read as fresh** - prevention: each row shows its date and a "stale" word, and Verify is disabled with the stale item named; recovery: "Collect" points at the field operation to file.
- **A clawback read as an arbitrary charge** - prevention: the alert shows the reason, the multiplier and the due date before any debit; recovery: "Pay clawback" shows the balance after, and the ledger keeps the debit line.

## Emotional experience and pacing

- **Before:** idealism - farming well should pay twice.
- **During:** paperwork patience as evidence is checked, with a small triumph at verification.
- **After:** satisfaction at the sale, and a sharp, fair jolt if clawback lands.
- **Peak and ending:** verification issuing credits is the peak; the ledger row settling to paid - or clawed back - is the ending. Remove the feeling that a credit can be quietly double-paid.

## Juice and feedback moments

- **Verification issued** (level 3): the credit counter ticks up while the program badge stamps "verified"; reduced motion: final count with badge; sound: soft page stamp, opt-in.
- **Evidence checklist** (level 1): each item flips from stale to fresh with its date; reduced motion: instant flip; sound: none.
- **Sale receipt** (level 2): the ledger row turns from pending to sold and cash posts; reduced motion: row state change only; sound: none.
- **Clawback alert** (level 2): the alert card appears in amber with the amount owed and due date; reduced motion: static card; sound: none.

## Open questions

- Do students understand "acre-years" and "lb CO2e" without a glossary moment?
- Should auto-settlement be opt-in per credit or per program?
- Is a clawback too punishing for a first program, or exactly the lesson permanence needs?

## Acceptance criteria

- [ ] A student can enroll a field, gather evidence, verify and sell credits without JSON.
- [ ] Evidence gates are visible and stale evidence cannot verify silently.
- [ ] A credit is paid exactly once; the ledger shows which path paid it.
- [ ] Clawback debits cash and is explained with the reason and amount.
- [ ] Expired credits are retired visibly and do not pay.
- [ ] The pending value, paid value and NAV treatment are distinguishable.
- [ ] Stacking or duplicate claims are blocked with a reason.
- [ ] No program id, credit id or tool name appears on the board, ledger or sale receipt; fields are picked from named lists.
- [ ] Units are always named (carbon credits, lb CO2e, acre-years), the sale quantity is bounded by the verified balance, and the price is engine-derived and read-only.
- [ ] Pending, paid, expired and clawed-back values are visually and textually distinct; a pending credit is never styled as paid.
- [ ] The sale ends in an in-dialog receipt that reconciles to the ledger row, with "Sell another".
- [ ] The enrollment and sale flows are keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Credit rates, uncertainty reductions, program terms and registry fees are engine/catalog values.
- Evidence kinds and verification rules come from the environmental engine.
- Permanence breach detection and clawback multipliers are engine rules.
- How credit value enters NAV comes from scoring; the UI can only display what exists.
