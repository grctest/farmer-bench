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

## Core dependencies (out of scope)

- Credit rates, uncertainty reductions, program terms and registry fees are engine/catalog values.
- Evidence kinds and verification rules come from the environmental engine.
- Permanence breach detection and clawback multipliers are engine rules.
- How credit value enters NAV comes from scoring; the UI can only display what exists.
