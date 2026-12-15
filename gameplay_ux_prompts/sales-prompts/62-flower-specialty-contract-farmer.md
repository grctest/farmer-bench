# Recurring florist contracts - gameplay UX prompt

> Adapted from `prompts/sales-prompts/62-flower-specialty-contract-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Sign a standing order with a florist and become their dependable weekly supplier: keep the promised variety, hit every delivery slot, keep your paperwork in order, and watch a steady contract premium arrive - or feel the sting of a shortfall when you miss.

## Goals

- Make an offer readable before signing: price, premium, delivery schedule, required variety, documents and the shortfall penalty.
- Make obligations visible: a slot calendar, a document checklist and an identity requirement on every delivery.
- Teach contracts as a relationship: good deliveries build standing, missed slots cost money and trust.
- Keep settlement honest: the filed terms decide the price, and a mismatched variety or missing document is refused, not quietly paid.
- Let the player compare a contract against selling spot before committing.

## Where it appears

- **Guided Farm:** a "Contracts" inbox card with offers, an active Contract detail screen, and deadlines surfaced as suggestion cards.
- **Manual:** More Tools > Markets > Contracts (sign, deliver, view terms) plus Records for filed documents.
- **AI cockpit:** a contract job view showing the slot booked, documents checked, the delivery outcome and the shortfall charge.

## Core loop

1. **Notice** a new florist contract offer with a premium badge and an expiry date.
2. **Compare** it with spot prices and your expected bunch production.
3. **Sign** after reviewing terms, then file documents and book the first slot.
4. **Deliver** the contracted variety to the slot and see the settlement.
5. **Reconcile** the premium or shortfall and adjust next week's plan.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Review offer | Contracts inbox > offer | - | Opens the full terms with a spot comparison |
| Sign contract | Contract detail > "Sign" | Start day, optional addenda | Creates a contract with a schedule and obligations |
| File document | Contract detail > Documents | Document type, evidence | Marks a requirement met or shows what is missing |
| Book delivery slot | Contract detail > Calendar | Day, slot, lot | Reserves a due day and a lot for delivery |
| Deliver | Contract detail > "Deliver" | Lot, quantity | Settles the delivery against the filed terms |
| Skip or cancel | Contract detail > "Cancel" | Reason | Ends the contract with a penalty preview |
| Set the start day | Sign dialog > Start day | Picker of open days from the next week, default the first free slot | Shows the first due date and the shortfall preview for the term |
| Pick the delivery lot | Book slot dialog > Lot | Picker of on-hand lots with variety, bunches and grade; a mismatched variety is disabled with the reason | Reserves the lot for that slot |
| File evidence | Documents > File | Document type select and an evidence field, both required | Marks the requirement met or lists what is still missing |

## Screens and panels

- **Offer card:** florist name and standing, contract length, premium, minimum quantity, required variety, required documents and a countdown to the offer expiring.
- **Contract detail:** header with status (offered, active, at risk, completed), a settlement summary (contract price vs spot), a slot calendar, a document checklist and a delivery log.
- **Slot calendar:** week grid with booked slots, delivered slots, missed slots and the next due delivery highlighted.
- **Identity panel:** the contracted variety with a badge on the delivery lot; a wrong-variety lot is greyed out with a reason.
- **Shortfall meter:** delivered versus required, with the estimated charge if the season ended today.
- **Empty state:** "No contract offers yet. Florists offer contracts once you've delivered a few good bunches."

## Feedback and consequences

- **Before commitment:** the premium versus spot, the shortfall penalty per missed unit, the documents required and the first due date.
- **After commitment:** journal lines ("Florist contract delivered: 300 bunches, premium $64.20"), an inbox reminder before each slot, and the updated shortfall meter.
- **Warnings:** "Delivery due in 1 day - no slot booked", "This lot is 'Mixed' but the contract requires 'Sunflower'", "Document missing: variety declaration".
- **Never hide:** the shortfall charge, the premium, the required identity and the documents.
- **In-dialog receipt:** signing and delivering both end on a result card inside the dialog - the filed terms or the settlement line, the premium or shortfall amount, the next due slot - with "Deliver next slot" and "Done", not a toast.
- **The deal before commitment:** Review shows premium versus spot, shortfall per unit, required documents, first due date and cash before -> after; the premium is labelled a projection until a delivery settles it.

## Progression and unlocks

- **New player:** contracts appear after the first successful direct sale; the tutorial covers reading an offer and delivering once.
- **Mid game:** longer contracts, a second florist and a premium varieties requirement unlock.
- **Later:** renewal offers with better terms based on standing, and the AI cockpit adds a contract-risk column.

## Failure and recovery

- "Delivery refused: the lot's variety doesn't match the contract." -> button "Choose a matching lot".
- "Delivery refused: a required document is missing." -> button "File document".
- "You missed the slot. A shortfall charge of $48.00 has been posted." -> button "View settlement".
- "This contract is at risk: 2 of 4 deliveries remain and you have 120 bunches." -> button "Plan a cut".

## Workers and automation

- Harvesting the contracted variety, bunching and delivery are work orders assignable to crew.
- A contract assistant can remind the player of slots and missing documents; it never signs or delivers on its own.
- AI mode: the cockpit shows the model's slot bookings, deliveries, refusals and shortfall outcomes.

## Accessibility and comfort

- Keyboard path from Contracts inbox -> offer -> sign -> calendar -> deliver.
- Status uses text labels (Active, At risk, Missed) with icons, not color alone.
- The calendar has a list view for screen readers and keyboard users.
- Dates are written out ("Day 120, morning slot") rather than encoded.
- Numbers use units and tabular figures ("300 bunches, $21.40 net").
- At 360 px the slot calendar opens in its list view and the sign/deliver dialogs become bottom sheets; no horizontal overflow, and calendar cells, document checkboxes and lot rows keep 44 px targets.
- Axe is clean of serious/critical findings on the contract detail and both dialogs, and each control's name matches its visible label ("Variety declaration, missing", not a document code).

## Player mental model and learnability

- **Prerequisites:** the student has made a direct florist sale and knows a delivery needs a lot, a quantity and a day.
- **Likely misconception:** a contract guarantees the premium. It pays only if the variety matches, the documents are filed and the slot is met, so the contract detail must put the shortfall penalty beside the premium.
- **First success:** sign one short contract, file its documents, book a slot and make one on-time delivery.
- **Teaching order:** read the offer, compare it with spot, sign, file documents, book a slot, deliver, then reconcile the premium.
- **Safe practice:** the first contract is short, with a lenient penalty and a tutorial delivery, so a mistake is a lesson, not a wipeout.

## Usability risks

- **Delivering the wrong variety** - prevention: the contracted variety badge sits on the contract and on each lot; recovery: the refusal says "Choose a matching lot" and greys the mismatched lots.
- **Missing a required document** - prevention: the document checklist shows what is missing before the slot; recovery: "File document" from the refusal.
- **Missing a slot and not seeing the charge** - prevention: the slot calendar and inbox reminder precede the due day; recovery: the shortfall charge posts with a "View settlement" link.
- **Signing without comparing to spot** - prevention: the offer card includes a spot comparison; recovery: the cancel preview shows the penalty before the contract ends.
- **A disabled "Deliver" with no visible reason** - prevention: the button carries the blocking reason on its face ("No slot booked" or "Document missing") beside the fix; recovery: the reason links straight to the calendar or the document checklist.
- **Reading the premium as guaranteed income** - prevention: the shortfall meter shows delivered versus required with the charge if the season ended today; recovery: the delivery receipt prints premium and shortfall as separate lines.

## Emotional experience and pacing

- **Before:** ambition - a standing order feels like a real business.
- **During:** steady diligence on slots, documents and variety.
- **After:** reliable pride when the premium lands; accountability, not panic, when a shortfall hits.
- **Peak and ending:** the first on-time contracted delivery is the peak; the season reconciliation of premium versus shortfall is the ending. Remove the feeling that a refusal was arbitrary.

## Juice and feedback moments

- **Contract signed** (level 2): the offer card stamps "active" and the slot calendar fills in; reduced motion: instant calendar; sound: pen scratch, opt-in.
- **Delivery settled** (level 2): the premium line posts and the shortfall meter drops; reduced motion: final meter; sound: none.
- **Slot reminder** (level 1): the next due slot pulses once on the calendar; reduced motion: static highlight; sound: none.
- **Shortfall charge** (level 3): the charge appears in amber on the meter and in the journal; reduced motion: static amount; sound: none.

## Open questions

- Is one contract at a time enough for a first season, or do florists offer several?
- Should the shortfall penalty scale with the missed premium or be flat per unit?
- How much paperwork is teaching, and how much is just friction?

## Acceptance criteria

- [ ] A student can read an offer, sign, book a slot and deliver without reading JSON or a tool name.
- [ ] The premium and shortfall penalty are shown before signing.
- [ ] Required documents and variety identity are visible on the contract and on the delivery lot.
- [ ] A wrong-variety or missing-document delivery is refused with the enabling action.
- [ ] A missed slot posts a visible shortfall charge and appears in the journal.
- [ ] The contract can be cancelled with a penalty preview.
- [ ] Settlement results can be inspected from the contract screen.
- [ ] A refused delivery leaves cash and inventory unchanged.
- [ ] No raw tool name, JSON or contract id appears on the offer or delivery screens; the offer is named by florist and terms.
- [ ] Every field is bounded and defaulted: the start day is a picker of open days, quantity is capped by the reserved lot, and premium and shortfall are unit-labelled currency figures.
- [ ] Current state sits beside each choice: spot price next to the contract price, documents filed or missing, and the next due slot.
- [ ] Signing and delivering end in an in-dialog receipt showing the premium or shortfall and the next obligation.
- [ ] A 360 px render of the contract detail and dialogs has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- The exact programme premium, shortfall formula and slot mechanics are engine rules; the UI displays published terms.
- Whether a recurring florist programme exists in the catalog is catalog truth; the UX must show offers only when the game can actually settle them, and mark a term unavailable rather than decorate with it.
- Identity gating and cleanout/handling evidence are engine checks; the UI explains pass/fail.
- Delivery scheduling and receivable posting are engine systems.
