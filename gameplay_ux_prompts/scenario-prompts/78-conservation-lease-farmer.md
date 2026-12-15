# Conservation-lease farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/78-conservation-lease-farmer.md`. Focus: the Guided Farm experience of enrolling land, honouring duties and collecting annual payments over a full season.

## Player fantasy

You are the steward who makes land pay without cropping it. You read the terms like a landlord, enroll the acres where a yearly payment beats a risky harvest, and keep every duty so the payment arrives clean. The satisfaction is a signed page, a payment posted, and a field that is doing something else for you.

## Goals

- **Read the offer**: valid enterprise kinds, payment bands, restrictions, duty dates and clawback terms before enrolling.
- **Enroll deliberately**: choose a field and acres, and see exactly which acres leave production.
- **Honour the terms**: acknowledge every duty on time and understand what a missed duty costs.
- **Exit cleanly**: terminate or let the term expire, with the clawback previewed if it applies.
- **Weigh the opportunity cost**: the annual payment against the crop contribution the acres would have made.
- **Count it once**: the payment should appear in cash and NAV exactly once, with a season recap.

## Where it appears

- **Guided Farm:** a Land desk with an Enterprises tab; a parcel card with enrolled acres; an enrollment dialog; a duty calendar; a clawback preview; a termination dialog; a payment history; an opportunity-cost comparison; suggestion cards and journal/inbox lines.
- **Manual:** the land-enterprise tool group with entity pickers and schema-driven forms - brief here.
- **AI cockpit:** a land view of enrollment calls, duty state and rejected codes - brief here.

## Core loop

1. **Notice** the parcel card: eligible fields, enrolled acres, the annual payment, duties due and any clawback risk.
2. **Choose** to enroll, honour a duty, terminate, or compare against cropping.
3. **Confirm** after a preview that names the payment, the restriction on the enrolled acres, the duty list and the early-exit clawback.
4. **See** the payment post, the field marked, and the duties appear on the calendar.
5. **Plan** the next duty or the termination date, with the payment history as the long view.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read status | Land desk > Enterprises | - | Kinds, bands, active enrollments, duties and clawback previews |
| Enroll land | Land desk > Parcel > Enroll | Field, kind, acres | An enrollment with an annual payment and a restriction on the enrolled acres |
| Honour a duty | Land desk > Duty calendar | Enrollment, duty | A one-time acknowledgement that keeps the payment |
| Terminate | Land desk > Enrollment > Terminate | Enrollment | An early exit with its clawback, or a clean release |
| Compare uses | Land desk > Parcel > Compare | Field | Annual payment against the crop contribution on the same acres |
| Review payments | Land desk > Payment history | Season | Each annual payment, its date and its NAV treatment |
| Pick the enterprise | Enrollment dialog | Field, kind | A kind picker showing each kind's payment band and restriction summary; an ineligible kind is disabled with its reason |
| Set the acres | Enrollment dialog | Field, acres | A bounded whole-acre slider (1 to the field's eligible acres, default all) with the unit "acres" and the annual payment updating live |

## Screens and panels

- **Parcel card (always visible):** field, acres, use (crop, easement, hunting lease), annual payment, duties due and the one enabling verb.
- **Enrollment dialog:** kind picker with the payment band, a plain-language restriction summary ("no cropping on enrolled acres" for an easement), acres with a slider, duty dates, and the clawback terms.
- **Duty calendar:** one row per duty with due date, acknowledgement state and the consequence of a miss.
- **Clawback preview:** the amount, the reason and the cash available, shown before termination or a missed duty.
- **Payment history:** annual payments with their ledger line and a note that each is counted once.
- **Opportunity-cost compare:** the payment column against a crop contribution estimate for the same acres, with the estimate labelled.
- **Empty state:** "No land enterprises yet. The Land desk shows which fields are eligible and what each kind pays."

## Feedback and consequences

- **Before commitment:** annual payment, restricted acres, duty list, clawback terms, and the crop contribution foregone.
- **After commitment:** the payment posts, the field is marked with its use, and duties appear on the calendar.
- **Warnings:** a duty due soon, a missed duty, an approaching expiry, a partial-acre restriction, and a termination that would claw back.
- **Never hide:** which acres stop cropping, that a hunting lease does not impose the same restriction, the clawback, or whether a payment is already in NAV.
- **In-dialog receipt:** an enrollment keeps its receipt in the dialog - seal, field, acres, the annual payment, the restriction and the duty dates - until the player dismisses it.
- **Deal before commitment:** the review repeats the payment, restricted acres, duties, clawback terms and the crop contribution foregone on one screen with the estimate labelled, and Back keeps the field and acres.

## Progression and unlocks

- **New player:** one eligible field and one easement; "Read the terms" -> "Enroll" -> "Honour the first duty".
- **Mid game:** hunting leases, multiple parcels, the duty calendar.
- **Later:** a portfolio of enrollments, clean expiries, and the opportunity-cost comparison across a year boundary.

## Failure and recovery

- "This field is already enrolled." -> Link to the existing enrollment.
- "A duty is due in 3 days and not acknowledged." -> The calendar row is one click from the action.
- "Termination now would claw back $2,400." -> Show the amount and the cash available before confirming.
- "This parcel is not eligible for a conservation easement." -> Show the reason and the eligible kinds.
- Every rejection stays in the journal with a plain code and the next valid action.

## Workers and automation

- Land enterprises need little crew: the desk shows the owner hours for paperwork and any inspection visit.
- Duties are calendar items, not hidden automation; the player acknowledges them.
- The annual payment is a scheduled engine event; the player sees the date and the posted amount.

## Accessibility and comfort

- Full keyboard path: map -> Land desk -> parcel card -> enrollment dialog -> confirm; focus is trapped and restored.
- Enrollment, duty and clawback states carry an icon and a word, never color alone.
- Units always: acres, $/acre, $ and days; tabular figures for money.
- The duty calendar has a text list view; the comparison has a table toggle.
- Reduced motion removes the payment count-up; the settled amount remains. Sound is opt-in.
- 8th-grade copy; "easement", "clawback" and "hunting lease" are explained on first use.
- At 360 px the enrollment dialog and duty calendar fit one column with no horizontal overflow, and the acres slider, kind rows and duty buttons keep 44 px targets.
- Axe reports no serious or critical violations with the enrollment and termination dialogs open; the acre slider's accessible name includes its value and unit.

## Player mental model and learnability

- **Prerequisites:** the student knows land can be owned or rented, and that a contract has terms.
- **Likely misconception:** that an enrollment is free money and that enrolled acres can still be cropped. The dialog must state the restriction before confirm, and the duty calendar must show the obligations.
- **First success:** the first annual payment posted with a clean duty record.
- **Teaching order:** read the offer -> enroll -> honour a duty -> see the payment -> compare with cropping -> terminate or expire.
- **Safe practice:** practice mode with one field; the enrollment is previewed; a termination shows the clawback before confirm.

## Usability risks

- **Partial-acre restriction surprises the player** - prevention: the dialog names exactly which acres leave production and the parcel card marks them; recovery: the compare view shows the alternative.
- **A duty is missed silently** - prevention: the calendar, an inbox reminder and a countdown; recovery: the clawback preview and the next valid action.
- **The payment is double-counted in NAV** - prevention: the payment history says "counted once" and the NAV line shows its basis; recovery: if the engine cannot attribute it, show an honest unavailable state.
- **A hunting lease is assumed to stop cropping** - prevention: each kind carries its own restriction summary; recovery: the parcel card shows the actual use.
- **A missing payment band reads as $0** - prevention: an unpublished band shows "band not published", never $0; recovery: the payment history lists posted amounts with their dates.
- **Terminate is disabled with no visible reason** - prevention: it names the blocking duty or the clawback on its face; recovery: the duty calendar row is one click from the action.

## Emotional experience and pacing

- **Before:** possibility - the land can earn without a plough.
- **During:** careful reading - terms, dates, acres.
- **After:** relief when the payment posts; unease when a duty or clawback appears.
- **Peak and ending:** the peak is a clean annual payment; the ending is the season recap with the land income and the acres that stayed wild. Remove the feeling of fine print: the terms should be readable in one screen.

## Juice and feedback moments

- **Enrollment posts** (level 2): the parcel card marks its use and the annual payment line settles; reduced motion: static card; sound: a warm paper stamp, opt-in.
- **Duty acknowledged** (level 1): the calendar row ticks with its date; reduced motion: static tick; sound: none.
- **Clawback posts** (level 2): the ledger line lands with its reason; reduced motion: static line; sound: one low note, opt-in.
- **Clean term expiry** (level 3): the enrollment closes and the field returns to the crop pool; reduced motion: final state; sound: a quiet, satisfied chord, opt-in.

## Open questions

- Should the payment band be fixed or negotiated?
- How much contract text is enough to teach the restriction without a wall of legal prose?
- Is a hunting lease a distinct fantasy, or a variant of the same desk?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The enrollment dialog states the payment, the restricted acres, the duties and the clawback before confirm.
- [ ] A conservation easement stops cropping on the enrolled acres and a hunting lease does not.
- [ ] Every duty has a due date, an acknowledgement state and a consequence.
- [ ] Termination previews the clawback and the cash available.
- [ ] The payment appears once in cash and NAV, and the history says so.
- [ ] The opportunity-cost comparison labels its crop estimate.
- [ ] Any value the engine does not publish - a future payment, a NAV attribution - shows an honest unavailable state.
- [ ] No raw tool name, JSON or enterprise id appears on the enrollment dialog; kinds and fields are labelled choices.
- [ ] Acres is a bounded whole number with its unit and default, and the annual payment updates from it.
- [ ] An ineligible kind is disabled with its reason, and a missing payment band reads "not published", never $0.
- [ ] The review shows payment, restricted acres, duties, clawback and foregone crop before commitment, and ends in an in-dialog receipt.
- [ ] At 360 px both dialogs have no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the parcel card.

## Core dependencies (out of scope)

- Land enterprise kinds, payment bands, restriction flags, duty breach detection and clawback are engine rules; the UI displays their results.
- The annual payment schedule, expiry sweep and cash posting are engine authority.
- Field use, agronomy gating on enrolled acres and NAV treatment are engine rules.
- If the engine does not publish a NAV bucket for the payment or a future band, the UI shows an honest unavailable state rather than a UI estimate.
