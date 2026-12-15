# Ecosystem credit integrity - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/55-ecosystem-credit-integrity-farmer.md`. Focus: the Guided Farm experience of enrolling land, earning carbon, water and biodiversity credits that reflect real stewardship, and living with verification, permanence and expiry.

## Player fantasy

You are not just growing crops; you are building a record of care. You want to feel the integrity of the thing: an enrolled riparian strip, a credit balance that comes from real acres and real practices, a verifier who checks rather than rubber-stamps, and a permanence rule that keeps you honest. Paper enrollment should feel hollow; stewardship should pay.

## Goals

- **See the portfolio**: enrolled enterprises, credit balances by kind, verification status and how credits sit in NAV.
- **Enroll deliberately**: enrolling land requires the practice to be real and the commitment understood, with acres and expected accrual shown.
- **Watch credits accrue**: per-acre-year accrual from actual enrolled acres, with the rate and the payment visible.
- **Pass verification**: credits are checked against practice; a failed check shows what was missing and what to fix.
- **Respect permanence**: a reversal triggers clawback and records expire, with live consequences - not dead helpers.
- **Price the NAV**: credits appear in NAV with their basis and their uncertainty.
- **Score the season**: the recap separates paper credits from verified ones.

## Where it appears

- **Guided Farm:** the ecosystem desk with the portfolio, enrollment dialog, verification card, permanence banner, NAV line and payment history.
- **Manual:** ecosystem and land forms with enterprise pickers for enrollment, verification and sale - brief.
- **AI cockpit:** the credit view with enrolled acres, balances, verification calls, clawback events and NAV deltas - brief.

## Core loop

1. **Notice** the portfolio and any verification or permanence flag.
2. **Choose** to enroll, verify, hold, or sell credits.
3. **Confirm** with the acres, commitment, expected accrual and risk in view.
4. **See** the verification result, the payment and the journal record.
5. **Plan** the next practice or the next verification window.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the portfolio | Ecosystem desk | - | Enterprises, balances, status, NAV |
| Enroll land | Portfolio > Enroll | Enterprise, practice, acres | Creates the record; accrual estimate shown |
| Verify credits | Verification card > Verify | Year, enterprise | Checks practice; passes or lists gaps |
| Review permanence | Permanence banner | - | Reversal risk, clawback amount, expiry |
| Sell or retire | Credit ledger > Sell | Kind, units, buyer | Settles payment; updates NAV |
| Review payments | Payment history | Year | Accrual, verification and payment lines |
| Confirm enrollment | Enrollment dialog > Review | Enterprise picker, practice, acres (bounded to the parcel), commitment term | Creates the record after the permanence terms are acknowledged |

- Enrollment controls: the enterprise is a picker with its acres and practice status, acres are bounded to the eligible parcel and default to it, and the commitment term is a labelled select; no raw id is typed.

## Screens and panels

- **Portfolio table:** enterprise, practice, acres, credit kind, accrued units, verified units, status chip and NAV value.
- **Enrollment dialog:** practice description, acres, commitment period, expected units per year (estimate) and the permanence terms in plain language.
- **Verification card:** what is checked, the evidence on file, the result, and the gaps with a fix link.
- **Permanence banner:** "A reversal on this parcel would claw back 120 credits and expire the 2024 record." with the amount and the cause.
- **NAV line:** credits with their basis and a note that the value is an estimate until sale.
- **Payment ticket:** accrual, verified share, price, payment and fees.
- **Empty state:** "No enrolled land. Stewardship practices on real acres generate credits - enroll a parcel to begin."

## Feedback and consequences

- **Before commitment:** acres, commitment, expected accrual, permanence terms and the verification requirement.
- **After commitment:** the record, the journal line and the next verification date.
- **Warnings:** a practice that no longer qualifies, a reversal risk, expiring records, and a verification shortfall.
- **Never hide:** that accrual is an estimate, the clawback rule, or the difference between enrolled and verified units.
- **In-dialog receipt:** enrollment ends with a receipt - parcel, practice, acres, expected units (estimate), commitment and the next verification date - with "Enroll another" and "Done".
- **Deal visible before commitment:** the review shows acres, expected annual units (labelled estimate), the commitment length and the clawback rule in plain words before Enroll.

## Progression and unlocks

- **New player:** one small parcel and one credit kind.
- **Mid game:** verification, multiple practices and the NAV view.
- **Later:** permanence events, market sale and multi-year comparison.

## Failure and recovery

- "This parcel is not eligible: the practice record is missing a habitat note." -> links to the practice record.
- "Verification failed for 2024: 40% of units lacked evidence." -> shows the gap and the re-verify path.
- "The record has expired." -> shows the expiry date and whether any units remain.
- "No buyer for this credit kind today." -> lists active channels.
- Every refusal stays in the journal with the reason and the next valid action.

## Workers and automation

- Practice work - planting a buffer, fencing a creek, setting habitat - is crew work with cost and a completion date; credits only accrue once the practice is recorded.
- A verifier appointment is scheduled, not instant; the queue shows it.

## Accessibility and comfort

- Credit kinds are labelled, not colour-coded; status is a word plus an icon.
- Units, acres and money use tabular figures with units.
- The permanence banner is persistent and keyboard-focusable.
- Reduced motion: the NAV line updates in place.
- Plain language for "permanence", "clawback" and "verification" with tooltips.
- At 360 px the portfolio table becomes stacked cards with each unit's label and value, and the enrollment dialog has no horizontal overflow; its fields are 44 px.
- Axe reports no serious or critical violations on the ecosystem desk; the NAV figure's accessible name includes "estimate" and the permanence banner is a focusable landmark.

## Player mental model and learnability

- **Prerequisites:** some farm practices store carbon or protect water; someone pays for that; the payment depends on proof.
- **Likely misconception:** "Enrolling is the same as earning." Enrollment creates a record; credits accrue and verify from practice - the portfolio separates the three.
- **First success:** enrolling a parcel and seeing the first accrual line.
- **Teaching order:** portfolio -> enroll -> accrual -> verify -> payment -> permanence.
- **Safe practice:** practice mode; enrollment is reversible before the first verification.

## Usability risks

- **Paper enrollment is assumed to pay** - prevention: show enrolled and verified units side by side; recovery: the verification card lists the gaps.
- **The NAV number is read as cash** - prevention: label the basis and the estimate; recovery: the payment ticket shows realized value.
- **A clawback feels like a bug** - prevention: the permanence banner explains the cause and amount; recovery: the ledger shows the event.
- **Trust risk:** a free-text note marker deciding settlement - prevention: surface the evidence checklist; recovery: the verification result names what counted.
- **Expected units are read as a payment** - prevention: the estimate tag and the word "expected" on the enrollment review; recovery: the payment ticket shows verified units and the realized price.
- **Verify is disabled with no reason** - prevention: the card says what is missing ("no practice record for 2024") next to it; recovery: the fix link stays on the card.

## Emotional experience and pacing

- **Before:** quiet idealism about stewardship.
- **During:** careful bookkeeping as the player matches practices to evidence.
- **After:** either the satisfaction of verified credits or a resolve to fix the record.
- **Peak and ending:** the peak is a verification pass; the ending is the season's NAV. Remove the sense that this is a free-money button.

## Juice and feedback moments

- **First accrual posts** (level 2): the units tick into the ledger with the acres named; reduced motion: final units; sound: a soft ledger tick, opt-in.
- **Verification passes** (level 3): the status chip turns to verified and the evidence list checks off; reduced motion: static check list; sound: one clean chime, opt-in.
- **Payment settles** (level 2): the ticket posts and the NAV line moves; reduced motion: final numbers; sound: a cash register, opt-in.

## Open questions

- How much of the counterfactual ("would this have happened anyway?") should a student see?
- Should credits be sellable at any time, or only after verification?
- How should a permanence reversal be taught without feeling punitive?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The portfolio shows enrolled enterprises, accrued and verified units, status and NAV.
- [ ] Enrollment requires a recorded practice and shows the commitment and permanence terms.
- [ ] Verification compares credits to practice and lists gaps when it fails.
- [ ] A permanence reversal and record expiry produce a visible clawback with a cause.
- [ ] NAV labels the credit value as an estimate until sale.
- [ ] Unpublished credit values show an honest unavailable state.
- [ ] No raw enterprise id appears; the enterprise is a picker and acres are bounded to the eligible parcel with a default.
- [ ] Enrolled, verified and estimated units are visually distinct everywhere; NAV is labelled an estimate until sale.
- [ ] Enrollment ends in a receipt with the commitment and next verification date, and a permanence reversal names its cause and clawback.
- [ ] At 360 px the portfolio stacks without horizontal overflow and status is a word plus icon.
- [ ] A test names the "enrolled is not verified" case and asserts the gaps list renders.

## Core dependencies (out of scope)

- Credit rates, accrual, verification, clawback and expiry are engine authority.
- NAV treatment and payment settlement remain engine finance and market systems.
- Evidence requirements are engine certification rules; the UI presents the checklist.
